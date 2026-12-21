---
title: "magic-xiaodai 情绪 Sprite + Reaction Bot 系统架构 v3.0（产品里程碑 v0.3.0）"
version: "v3.0"
status: "✅ 设计完成"
created: "2026-12-20"
supersedes: "v2.0（已归档 archive/system_architecture_v2.0_20261220.md；其 §4 JitterLoop 定案参数挂起为后续研究方向，§3 词表与 §5 素材准入被本文档继承）"
version_notes:
  - "终裁翻转：自行编排执行序列（程序帧驱动）抽帧/跳帧现象严重且当前无解，本期交付回到按主题播放 .gif 的守成方案"
  - "守成响应层升格为本期主交付：GIF 直挂 + 预载零闪白 + 排队语义 + 可插拔识别器"
  - "新增 §4 对外接口协议：UMD 挂载、构造/方法/事件/识别/素材六段协议与接入示例（用户明令要求）"
  - "32 帧 WebP sheet 与 PNG 帧素材保留库内，行为层路线连同 v2.0 §4 定案参数挂起为后续迭代方向"
version_history:
  - "v1.0 as-built 初始版本（对应交付版本 2.0.1/2.0.2）"
  - "v2.0 v0.3.0 换代设计（B1 JitterLoop + 守成组合定案；POC 结论见 analysis/poc_32frame_adoption/README.md）"
  - "v3.0 盲评后终裁：B1 行为层抽帧/跳帧缺陷无解，本期 GIF 守成交付 + 接口协议明确化"
---

# magic-xiaodai 情绪 Sprite + Reaction Bot · 系统架构 v3.0

## 版本坐标对应

| 坐标 | 值 | 说明 |
|---|---|---|
| 产品里程碑 | **v0.3.0** | 本文档的设计对象（issue #4 的情绪辨识度与抖动问题在此版本解决） |
| 交付包版本 | 3.0.0 → **3.1.0** | `tools/build.mjs` 的 `VERSION`，打进交付 JS 头部（major：素材换代 + 行为层形态翻转；v3.1：idle 待机主题增补，见 §10） |
| 素材包 | v3.0.0-v4 → **v3.0.0-v5** | 视频采样 32 帧资产（存量 6 主题 GIF 主交付 + WebP sheet/PNG 帧留档；v5 = v4 逐字节一致 + 4 个 idle 待机主题） |
| 文档版本 | system_architecture v3.0 + **v3.1 增补** | 本文档，supersedes v2.0（已归档） |

> 引用链：设计动议 [analysis/research_32frame_adoption_v2.md](../analysis/research_32frame_adoption_v2.md)（status: adopted）· POC 结论与证据 [analysis/poc_32frame_adoption/README.md](../analysis/poc_32frame_adoption/README.md)（机器判据全过 + 盲评与终裁记录）· 上一版设计 [archive/system_architecture_v2.0_20261220.md](archive/system_architecture_v2.0_20261220.md)

## 目录

- [1. 设计概述](#1-设计概述)
- [2. 交互原理](#2-交互原理)
- [3. 情绪主题映射设计](#3-情绪主题映射设计)
- [4. 对外接口协议](#4-对外接口协议)
- [5. 素材方案与应用计划](#5-素材方案与应用计划)
- [6. 降级与无 JS 场景](#6-降级与无-js-场景)
- [7. Demo 与演示页面计划](#7-demo-与演示页面计划)
- [8. 实施路线](#8-实施路线)
- [9. 与 v1.0/v2.0 架构的对应关系](#9-与-v10v20-架构的对应关系)

---

## 📋 文档概述

v0.3.0 完成素材与交付形态的换代。POC 三臂（B1 JitterLoop / C 短语平移 / 守成 GIF 循环）机器判据全部通过后进入盲评：守成连贯性最好但长时间看穿帮，B1 扰动可感知但存在跳帧感（幅度收窄至 ±(2..3) 后仍有抽帧现象），C 短语拼接观感最差出局。**用户终裁（2026-12-20）：自行编排执行序列的抽帧/跳帧现象太严重、当前可能不太好解决，本期交付回到「按主题播放 .gif」的守成方案**。据此本文档把守成响应层升格为本期主交付形态（GIF 直挂 + 预载零闪白 + 排队语义 + 可插拔识别器），新增 §4 对外接口协议明确 JS 暴露面与使用方式；32 帧 WebP sheet 与 PNG 帧素材保留库内，行为层路线连同 v2.0 定案参数挂起为后续迭代方向。

## 1. 设计概述

### 1.1 设计目标

1. **情绪辨识度**（issue #4）：6 主题在素材内容层天然可辨（视频表演采样），识别层词表经实测 41 场景盲评驱动两轮增强（§3.2）。
2. **真实感与零穿帮**：GIF 承载视频采样的天然内容真实感，5s 精确自循环，无程序抽帧/跳帧，连贯性盲评最优。
3. **零依赖交付不变**：单文件 JS + 素材目录，无构建工具、无第三方库。

### 1.2 设计依据（POC 结论与终裁引用）

| 判据 | 结果 | 对设计的输入 |
|---|---|---|
| 素材规格 / 连续性 / 体积（H1/H2/H5） | 全过 | 相邻 IoU min 0.9584、环接 min 0.9502；GIF 4.48MB/6 主题 |
| 守成运行时（响应层工程化） | 全过 | 预载零闪白 / 排队语义 / 事件协议 / 可插拔识别器全部工程可行 |
| 盲评（H12） | 守成连贯性最好；B1 有跳帧感 | B1 幅度收窄至 ±(2..3) 仍不理想 |
| 终裁（2026-12-20） | **行为层路线本期出局** | 抽帧/跳帧现象严重且当前无解 → 本期按主题播放 .gif |
| 识别词表盲评反馈 | 41 场景 83% 漏报 → 增强后全命中 | 6 主题词表两轮增强定稿（§3.2） |

### 1.3 行为层路线的处置（挂起而非废弃）

程序帧驱动的抽帧/跳帧缺陷是**素材与机制的矛盾**（视频采样相邻帧内容连续，程序跳变落点无论如何收窄都是内容不连续点），参数收窄只能缓解不能消除。处置：

- 32 帧 WebP sheet **保留库内**（`webp_archive` 字段与校验门槛不变，`verify_assets.py` 在库断言依赖）；PNG 帧素材**已随 2026-12-21 仓库精简移除**（勘误：本稿原写「32 帧 WebP sheet + PNG 帧素材保留库内」，精简后 PNG 部分（`sheets/` `frames*/`）不复存在，重启行为层需重新产线）；`import_v3_assets.py` 产线工具已随 STORY-1-02 POC 清理退役，新素材准入走其历史版本校验；
- JitterLoop 定案参数与状态机**存档于 v2.0**（archive/）与 POC 证据目录，重启时从存档续研；
- 后续研究方向（不承诺排期）：帧间过渡掩码 / 主题内片段化播放 / 素材重采样提高相邻冗余。

## 2. 交互原理

对外 API 保留响应层三入口：`reactToMessage(text)`（消息驱动）、`request({ emotion })`（业务直驱，等预载原子切换）、`setEmotion(emotion)`（GIF 档下与 request 等价——见 §4.3 语义注）。链路是「识别 → 映射 → 素材切换」三段：

**图 1　消息情绪响应时序（GIF 守成档）**

```mermaid
sequenceDiagram
    participant U as 业务方/用户
    participant R as 响应层 Runtime
    participant C as 识别器 classifyMessage
    participant P as 预载器 Preloader
    participant S as 素材层 GIF

    U->>R: reactToMessage(text)
    R->>C: classify(text)
    Note over C: 规则链逐主题匹配<br/>score = 词长 + 主题位次权重
    C-->>R: { emotion, matched, score }
    R->>P: ready(target) 查预载缓存
    alt 已缓存（decode 完成）
        P-->>R: 立即就绪
    else 未缓存
        P->>S: 加载目标 GIF
        S-->>P: decode 完成
        P-->>R: 就绪（排队期间后写覆盖先写）
    end
    R->>S: 原子换 img.src（零闪白）
    R-->>U: emotion / reaction 事件
```

要点：

- **预载原子切换**：目标 GIF decode 完成后才换 `img.src`，切换瞬间无闪白、无空帧；未预载主题首切有一次加载等待（可暖机消除，§4.6）。
- **排队语义**：预载中再收到新 `request` 以后写为准，被覆盖目标不产生中间切换（issue #2 回归语义保留）。
- **可插拔识别器**：`persona.classifier` 整体覆盖默认规则链（产品可接自己的模型/词典，§4.5）。

## 3. 情绪主题映射设计

### 3.1 六主题语义边界

| 主题 | 语义边界（进） | 语义边界（不进） |
|---|---|---|
| apologizing | 己方失误、认错、缓和 | 对方抱怨（那是 confused/overwhelmed 语境） |
| overwhelmed | 过载、疲惫、无语、崩溃、摆烂 | 中性陈述带「累」字旁字词（累加） |
| confused | 困惑、没看懂、疑问 | 反问修辞（靠问号+词组联合判定） |
| working | 收到具体任务、操作指令 | 单纯情绪宣泄 |
| answering | 请求解释、介绍、对话开启 | 工单式操作指令（归 working） |
| waiting | 兜底：无任何命中、暂停/待机指令 | —（永不误抢，仅兜底与显式待机词） |

### 3.2 规则表与消歧机制（v0.3.0 增强版，两轮实测定稿）

匹配评分：`score = 匹配词长 + 主题位次权重`，位次权重 apologizing(6) > overwhelmed(5) > confused(4) > working(3) > answering(2) > waiting(1)——认错类最不可误判故权重最高。多主题同时命中取高分；无命中回 waiting。

**图 2　主题映射决策流**

```mermaid
flowchart TD
    T[输入消息文本] --> P{persona.classifier<br/>已配置?}
    P -- 是 --> CU[自定义识别器全权接管] --> EM
    P -- 否 --> R1{apologizing 规则}
    R1 -- 命中 --> SC
    R1 -- 否 --> R2{overwhelmed 规则}
    R2 -- 命中 --> SC
    R2 -- 否 --> R3{confused 规则}
    R3 -- 命中 --> SC
    R3 -- 否 --> R4{working 规则}
    R4 -- 命中 --> SC
    R4 -- 否 --> R5{answering 规则}
    R5 -- 命中 --> SC
    R5 -- 否 --> W[→ waiting 兜底]
    SC[score = 词长 + 位次权重<br/>多主题取最高分] --> EM[输出 emotion]
    CU -.可返回任意主题.- EM
    W -.显式待机词命中也走此路径.- EM
```

**v0.3.0 词表增强**（第一轮 POC 审视 + 第二轮 41 真实场景 83% 漏报驱动全主题扩充，定稿版）：

| 主题 | 增强内容 |
|---|---|
| apologizing | + 我错了/我的错/错在我/搞错了/弄错了/写错了/说错了/打错了/发错了/看错了/记错了/走错了/想错了/漏了/误会了/这锅我背/失手/是我问题/打扰了/失礼/冒昧 |
| overwhelmed | 扩至 60+ 词条：POC 冻结版（疲惫/好累/心累/无语/服了/麻了/裂开/破防/无奈/唉/叹气/摆烂/躺平/烦死/烦躁/心态崩…）+ 第二轮（扛不住/撑不住/绷不住/忙死/太忙/忙不过来/一堆事/活太多/困死/困了/没睡/要疯/疯了/头大/头秃/发愁/愁死/内卷/卷不动/加班/996/想辞职/不想上班/干不完/心力交瘁/精疲力尽/吃不消/burnout/exhausted/swamped…）；高危单字（累/烦/难/忙/困/急）刻意不收，「急」以紧急/急死/急疯词组收词（ISSUE-20261220-001：POC 冻结版曾裸收「急」致「不急，慢慢来」误报，正式实现已修正） |
| confused | + 没明白/没听懂/没懂/没看懂/看不懂/搞不懂/搞不明白/咋/啥/啥意思/啥情况/什么意思/什么情况/什么鬼/什么玩意/纳闷/费解/疑问/为什么/为何/如何/怎么回事/怎么弄/怎么用/怎么办/怎么搞/怎么回 |
| working | + 文档/需求/数据/bug/fix/上线/迭代/测试/优化/重构/联调/评审/review/合并/提测/跟进/翻译/搜一下/找一下/查一下/看一下/看下/过一下/统计/记录/归档/备份/导出/导入/配置/环境/服务/接口/日志/安装/升级/更新/发版/提交/commit/push/重启/启动/检查/部署/发布/打包/整理/排期/推进 |
| answering | + 请问/介绍/解释/回答/告诉我/帮我/说说/讲讲/聊聊/讲解/说明/咨询/问一下/问个/问下/总结一下/怎么说/科普 |
| waiting | 兜底 + 显式待机词：等等/等一下/等会/等会儿/稍等/先这样/先到这/就这样吧/就这样了/没事/没事了/不用了/待机/待命/下班/休息/暂停 |

高危单字消歧原则（铁律）：**歧义单字不进词表**——「错」（不错）、「累」（累加）、「烦」（麻烦）、「难」（好难）、「忙」（帮忙）、「困」（困难）、「急」（不急/别急）必须以双字以上词组收词，防规则误抢；纯语气/方言单字（咋/啥/唉）无歧义可收。实测守界：「今天天气不错」「累加一下数据」「麻烦你帮我看下」「这题好难啊」「帮个忙呗」「不急，慢慢来」「别急，文件马上处理好」均不落 overwhelmed/apologizing。

**实测接受边界**（多主题命中时按评分裁决，以下为低频场景的有意取舍）：

- 「如何优化性能」「问一下这个怎么用」→ confused（求解释词「如何/怎么用」位次权重高于任务词「优化」，求解释优先）
- 「统计加班数据」→ overwhelmed（「加班」位次 5 分 > 「统计」位次 3 分，加班强度语义优先）
- 「没事找事」→ waiting（显式待机词「没事」命中，兜底主题无视觉伤害，接受）

### 3.3 回归判据

词表任何变更后跑两臂 smoke（命中词全中 + 误报反例全不中），新增词必须成对提交：1 个命中样例 + 1 个不误抢反例。第二轮扩充已验证：45 真实场景样本全命中，高危守界反例全不误抢，`verify-b1.mjs` 17/17（断言 f 的 matched 期望随词表同步：语义词「什么意思」先于标点「？」命中）。

## 4. 对外接口协议

本章是 v0.3.0 交付 JS 的**对外契约**，实现蓝本为 POC 守成运行时（`demo/arm-fallback/xiaodai-fallback.js`，已验证：UMD 双端可用、预载零闪白、排队语义、事件协议、识别可插拔；该蓝本目录已随 STORY-1-02 POC 清理退役，git 历史可溯，正式实现在 `src/xiaodai-reaction-bot.js`）。S2 运行时正式化必须逐条满足本协议。

### 4.1 挂载形态（UMD）

| 环境 | 挂载 |
|---|---|
| 浏览器 `<script>` | 全局直挂**构造器** `XiaodaiFallback`（`new XiaodaiFallback(...)` 直接可用）；辅助 API 挂构造器静态属性：`XiaodaiFallback.classifyMessage` / `.THEMES` / `.VERSION`。**不挂命名空间对象**（曾导致页面 `new` 抛 TypeError 的已修缺陷，S2 须保持构造器直挂形态） |
| Node CommonJS | `require` 返回命名空间 `{ XiaodaiFallback, classifyMessage, THEMES, VERSION }`（Node 侧无 DOM，构造器仅用于代码载入审计，识别器可独立复用） |

S2 实施时全局名随正式化决策调整（如沿用主包 `XiaodaiReactionBot` 名保持旧接入兼容），**协议内容不变、仅名字映射**，调整须在 S2 Story 里显式记录。

### 4.2 构造协议

```js
new XiaodaiFallback(containerEl, options)
```

| options 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `basePath` | string | `'./'` | GIF 素材目录，文件名约定 `{theme}_32.gif`（§4.6） |
| `theme` | string | `'waiting'` | 初始主题（6 主题之一，非法值回 waiting） |
| `classifier` 或 `persona.classifier` | function | 无 | 自定义识别器整体覆盖默认词表（§4.5） |

构造副作用（协议承诺）：容器自动置 `320×364`、创建单个 `<img>` 子元素并立即挂当前主题；初始主题异步预载，完成前容器为空图（业务可先暖机，§4.6）。容器缺省抛 `Error`。

### 4.3 方法协议

| 方法 | 语义 | 返回 |
|---|---|---|
| `reactToMessage(text)` | 识别文本 → 内部 `request({ emotion })` → 发 `reaction` 事件 | `{ emotion, matched, score, from }` |
| `request({ emotion })` | 切主题：目标异步预载，decode 完成后**原子切换**（换 `img.src` 零闪白）+ 发 `emotion` 事件；预载中收到新 request **后写覆盖先写**，被覆盖目标无中间切换 | `this`（链式） |
| `setEmotion(emotion)` | `request` 的别名。**语义注**：与 v2.0.x 主包「立即切换回帧 1」不同——GIF 档无帧语义，本方法同样等预载原子切换，无视觉跳变代价 | `this` |
| `on(event, fn)` / `off(event, fn)` | 事件订阅/退订；回调异常被捕获不中断宿主 | `this` |
| `getState()` | 快照：`{ version, emotion, pending }`（pending 为预载中目标主题或 null） | object |
| `destroy()` | 清空监听与容器 DOM，之后零事件 | void |

### 4.4 事件协议

| 事件 | 载荷 | 时机 |
|---|---|---|
| `reaction` | `{ text, emotion, matched, score, from }` | `reactToMessage` 识别完成（无论主题是否变化） |
| `emotion` | `{ theme, emotion, matched }` | 主题切换**落地**时（预载完成原子切换后；`theme` 与 `emotion` 同值） |
| `error` | `{ message }` | 素材加载失败等不可恢复异常；pending 清空，状态保持切换前主题 |

保证：`destroy` 后零新事件；用户回调异常不中断运行时（内部 try/catch）。

### 4.5 识别协议（classifyMessage）

- 输入任意文本（null/空串 → `{emotion:'waiting', matched:'', score:0}`）；大小写不敏感。
- 默认规则链：6 主题位次权重（§3.2），`score = 匹配词长 + 位次权重`，多主题取最高分，无命中回 waiting。
- 自定义识别器 `classifier(text)` 全权接管：返回 `{ emotion, matched?, score? }`，emotion 非法值回 waiting；不配置则走默认词表。
- 纯函数无副作用，Node 侧可直接 `require` 复用（服务端预分类、测试断言）。

### 4.6 素材与预载协议

- **命名约定**：`{basePath}{theme}_32.gif`，6 主题 × 320×364、5s 精确自循环（waiting/working/answering/confused/apologizing/overwhelmed）。
- **预载缓存**：同一主题只加载一次；加载中重复请求合并等待，完成回调广播。
- **切换零闪白**：从预载缓存换 `img.src`（非裸换），未缓存主题首切等 decode 完成。
- **暖机 API**：`bot.preloader.ready(theme, cb)` 预载任意主题；接入方可在页面加载时全量暖机，之后所有切换零等待。

### 4.7 使用方式（接入示例）

**标准接入（浏览器三步）**

```html
<!-- 1. 引入（单文件，零依赖） -->
<script src="xiaodai-fallback.js"></script>

<!-- 2. 容器 -->
<div id="xiaodai"></div>

<!-- 3. 实例 + 消息驱动 -->
<script>
  var bot = new XiaodaiFallback(document.getElementById('xiaodai'), {
    basePath: 'assets/gif/'          // 目录约定：{basePath}{theme}_32.gif
  });
  bot.on('reaction', function (e) { console.log('识别：', e.emotion, '命中：', e.matched); });
  bot.on('emotion',  function (e) { console.log('主题切换 →', e.theme); });
  bot.reactToMessage('帮我部署一下');          // → working
  bot.request({ emotion: 'overwhelmed' });     // 业务直驱（等预载原子切换）
</script>
```

**全量暖机（可选，首切零等待）**

```js
XiaodaiFallback.THEMES.forEach(function (t) {
  bot.preloader.ready(t, function () { /* 该主题就绪 */ });
});
```

**服务端识别复用（Node）**

```js
const { classifyMessage } = require('./xiaodai-fallback.js');
classifyMessage('忙死了');   // → { emotion: 'overwhelmed', matched: '忙死', score: 7 }（勘误 2026-12-20：原稿误写 6，实测按 §3.2 公式为 7）
```

**无 JS 场景（纯素材直挂）**

```html
<img src="assets/gif/waiting_32.gif" width="320" height="364" alt="xiaodai" />
```

宿主页面自选主题直挂 GIF；损失识别层，素材循环表达不变。

## 5. 素材方案与应用计划

### 5.1 素材构成（v0.3.0）

| 资产 | 规格 | 状态 |
|---|---|---|
| GIF ×6 | 320×364，5s 精确循环，4.48MB/6 主题，1-bit alpha | **本期主交付素材**（按主题直挂） |
| WebP sheet ×6 | 5120×728（2 行 × 16 帧），q88，2.31MB/6 主题，alpha 全保留 | **留档**：行为层重启时素材就绪 |
| PNG 帧 | 6 主题 × 32 帧单帧 | **留档**：同上，兼静态位图复用 |

**图 3　素材结构与流转**

```mermaid
flowchart LR
    V[素材包 v3.0.0-v4<br/>视频采样 32 帧] --> G[GIF ×6 主交付<br/>4.48MB]
    V --> W[WebP sheet + PNG 帧<br/>留档 2.31MB]
    V --> T[import_v3_assets.py<br/>校验→sheet→stable_frames]
    T --> D[stable_frames.json<br/>逐帧稳定度 + top-8]
    G --> R[守成运行时<br/>按主题直挂 + 响应层]
    W -.行为层重启时.- B[挂起的 JitterLoop 路线<br/>存档 v2.0 §4]
    D -.同上.- B
```

### 5.2 应用计划（v0.3.0 实施 Story 的素材序）

> 实施收口注记（2026-12-20，STORY-1-01/1-02 落地后）：序 1-5 已按计划完成（落包基线以 `tests/verify_assets.py` `POC_BASELINE_SHA256` 指纹常量承担）；序 6 的准入工具 `import_v3_assets.py` 与中间数据 `stable_frames.json` 已随 POC 清理退役（git 历史可溯），行为层重启时按历史版本重跑校验。

1. GIF 素材进包：6 主题 `{theme}_32.gif` 落包内素材目录（POC `demo/arm-fallback/assets/` 已验证字节完整，sha256 校验进包）
2. `manifest.json` 升 v3：6 主题 GIF 档（`sheet` 寻址字段对 GIF 主题标注直挂模式），WebP/PNG 路径登记留档位
3. 运行时正式化（S2）：POC 守成运行时 → `src/` 主链路（协议 §4，全局名兼容决策在 Story 内记录）
4. `tests/verify.mjs` 适配：识别断言（§3.2 词表）+ 预载/排队/事件协议断言（POC 双端 smoke 蓝本）
5. 发布档：单文件 JS + GIF 素材目录；发布自检含 GIF 逐主题字节校验
6. 素材准入门槛不变：任何新素材过 `import_v3_assets.py` 校验——逐帧规格、相邻 IoU ≥0.95、环接 IoU ≥0.94

### 5.3 素材管线边界

v3 素材为**视频时间采样**，非插值生成，**不经 v4 稳定化与 fix_alpha 管线**；插值类新素材仍走旧管线不变。`build.py` 重写 manifest 丢帧位主题的坑在实施期规避：素材不经 build.py 进包。

## 6. 降级与无 JS 场景

**图 4　场景链**

```mermaid
flowchart TD
    A[宿主页面] --> B{JS 可用?}
    B -- 是 --> C[守成运行时<br/>识别 + 主题切换 + 事件]
    B -- 否 --> D[img 直挂单主题 GIF<br/>宿主自选主题]
    C -.识别无命中.-> E[waiting 兜底主题]
    D -.无识别能力.-> F[静态循环]
```

本期交付形态单一（GIF），无素材降级链；WebP 主档是**后续升档方向**而非本期降级位。GIF 硬边（1-bit alpha）在深色背景可见——使用文档注明「浅底场景观感最佳，深底可接受」（POC H8 方向性认可）。

## 7. Demo 与演示页面计划

终裁后 demo 两页定位翻转（本轮已实施）：

| 页面 | 定位 |
|---|---|
| `demo/arm-fallback/index.html` | **本期交付形态演示**：GIF 按主题播放 + 响应层完整能力（预载/排队/事件/可插拔识别），词表 v0.3.0 增强版（**已随 STORY-1-02 POC 清理退役，git 历史可溯**；同框架演示迁主仓 `index.html` / `preview-reaction-bot.html`） |
| `demo/arm-b1/index.html` | 行为层路线存档演示（JitterLoop 定案参数可调），供后续重启研究对照，不进交付 |
| `demo/arm-c/` | POC 出局臂归档，仅供裁决追溯（**已随 STORY-1-02 POC 清理退役，git 历史可溯**） |
| `demo/README.md` | 存档页定位 + 词表速览 + 本地打开方式 |

## 8. 实施路线

| Story | 内容 | 判据 |
|---|---|---|
| S1 素材落包 | §5.2 步骤 1~2（GIF 进包 + manifest v3 档） | sha256 逐主题校验 + verify 素材断言 |
| S2 运行时正式化 | §5.2 步骤 3（POC 守成运行时 → `src/` 主链路，满足 §4 协议） | 双端 smoke 全绿（UMD/构造/方法/事件/排队/识别断言） |
| S3 响应层词表 | §3.2 词表进正式识别器 | 45 场景样本 + 守界反例全绿 |
| S4 发布档 | §5.2 步骤 5 | `tools/release.py` 自检全过 |
| S5 demo 演示页 | 主仓演示页切 GIF 交付形态 | 浏览器实测三入口（消息/按钮/无 JS 直挂） |

依赖序 S1→S2→S3→（S4 ∥ S5）。全部完成后交付 JS `VERSION=3.0.0`，README 版本历史记 v0.3.0（issue #4 闭环）。

## 9. 与 v1.0/v2.0 架构的对应关系

| 机制 | v3.0 状态 |
|---|---|
| 不变量 1（帧序相邻差 ≤1） | **不再适用**：本期无程序帧驱动；GIF 循环由素材自带 |
| 不变量 2（8 关键位） | **不再适用**：同上 |
| 不变量 3（插值过 v4 + fix_alpha） | **适用面收窄**（同 v2.0）：仅插值类素材；视频采样走 import 工具校验准入 |
| 46 短语 + CADENCE 编排 | **出局**（C 臂盲评否定，v2.0 已裁决，维持） |
| JitterLoop 行为层（v2.0 §4） | **挂起**：抽帧/跳帧终裁出局，参数存档于 v2.0；素材保留，重启时从存档续研 |
| classifyMessage 5 规则 | **保留骨架，词表两轮增强定稿**（§3.2），可插拔覆盖不变 |
| request/reactToMessage 排队语义 | 保留（issue #2 回归语义不动，预载窗口期后写覆盖） |
| manifest 唯一事实来源 | 保留，v3 GIF 档结构 |

---

## 10. v3.1.0 增补：idle 待机主题（素材包 v3.0.0-v5 接入）

> 增补性质：**接口协议（§4）零变更**的向后兼容扩充——THEMES 6→10、寻址约定按帧数档参数化；
> 无未实证技术假设（GIF 直挂形态已实证，idle-blank 16 帧仅元数据参数差异），不触发 analysis proposal / POC 流程。
> 交付记录：EPIC-2（STORY-2-01 素材落包与门禁 / STORY-2-02 运行时与发行），2026-12-21。

### 10.1 主题与帧数档

| 主题 | label | 帧数档 | 表现 |
|---|---|---|---|
| `idle` | 待机中·俏皮 | 32 帧 / 5s | 眨眼 wink、手指点脸颊、侧望微笑 |
| `idle-sleepy` | 待机中·困倦 | 32 帧 / 5s | 眼皮下沉、打哈欠掩嘴、低头打盹 |
| `idle-curious` | 待机中·好奇 | 32 帧 / 5s | 睁大眼转头张望、身体前倾 |
| `idle-blank` | 待机中·发呆 | **16 帧 / 2s（例外档）** | 面无表情放空凝视；变化少故降帧率（125ms/帧，9 帧镜像循环） |

- 寻址约定从 `{basePath}{theme}_32.gif` 放宽为 **`{basePath}{theme}_{frame_count}.gif`**（标准档 `_32`、idle-blank `_16`），运行时以 `FRAMES` 例外表实现（未列出主题 = 标准档 32）。
- 素材形态不变（仍是 GIF 直挂自播），§5 素材方案对 idle 系列同样适用；idle 主题无 WebP 留档（`webp_archive` 归档机制维持存量 6 主题）。
- 门禁（`tests/verify_assets.py`）帧数/时长/fps/命名按主题声明参数化（档表 32→6.4fps/5s、16→8fps/2s）；sha256 冻结指纹基线 6→10 条（存量 POC 冻结 + idle v5 落包冻结），新素材准入沿用 POC §八 指纹门禁流程。

### 10.2 词表边界（§3.2 的 v3.1 扩充）

- 新增 idle 待机词规则，位次整体插在 `answering` 与 `waiting` 之间：`idle-sleepy > idle-curious > idle-blank > idle`；`waiting` 兜底语义不变。
- 词条全部双字以上词组（不变量 2 对新词同样适用）；「不困」「睡不着」否定语境不误报（守界反例回归断言）。
- **存量契约不动**：强负面困倦词（「困了」「困死」「想睡」「没睡」）维持 `overwhelmed`；「待机」「待命」维持 `waiting`；「陪我聊聊」落 `answering`（对话请求优先于待机）。
- 实测口径：57 场景全命中（45 存量 + 12 idle）+ 守界反例 10 条（`tests/verify.mjs` §3/§4）。

### 10.3 版本判定

新主题 + 词表扩充 = **MINOR**（发布SOP §7）→ 交付包 3.1.0；产品方初提的 3.0.1 经判定表复核改判（EPIC-2 定版决策记录）。

---

*本文档由 proposal v2（adopted）+ POC 证据目录 + 盲评终裁驱动成文；实施 Story（§8）完成后升版为 as-built 并归档本文档。v3.1 增补（§10）随 EPIC-2 落档，接口协议 §4 未动。*
