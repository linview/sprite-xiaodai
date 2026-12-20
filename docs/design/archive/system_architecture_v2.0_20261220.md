---
title: "magic-xiaodai 情绪 Sprite + Reaction Bot 系统架构 v2.0（产品里程碑 v0.3.0）"
version: "v2.0"
status: "✅ 设计完成"
created: "2026-12-20"
supersedes: "v1.0（as-built 2.0.x 现状文档，已归档 archive/system_architecture_v1.0_20261220.md，其描述的 v2.0.x 程序/素材双链路在 v0.3.0 实施前继续有效）"
version_notes:
  - "v0.3.0 定案：素材换代为 32 帧视频采样（WebP sheet 主档 + GIF 兜底档）+ B1 JitterLoop 行为层（窄跳变默认档）+ 守成响应层"
  - "交互原理与 6 主题情绪映射增强（规则表全面扩充 + 消歧机制显式化）"
  - "POC 证据链与盲评裁决（B1+守成组合，C 出局）驱动，全部关键假设已实证"
version_history:
  - "v1.0 as-built 初始版本（对应交付版本 2.0.1/2.0.2）"
  - "v2.0 v0.3.0 换代设计（采纳 analysis/research_32frame_adoption_v2.md，POC 结论见 analysis/poc_32frame_adoption/README.md）"
---

# magic-xiaodai 情绪 Sprite + Reaction Bot · 系统架构 v2.0

## 版本坐标对应

| 坐标 | 值 | 说明 |
|---|---|---|
| 产品里程碑 | **v0.3.0** | 本文档的设计对象（issue #4 的情绪辨识度与抖动问题在此版本解决） |
| 交付包版本 | 3.0.0 | `tools/build.mjs` 的 `VERSION`，打进 `xiaodai.js` 头部（major：素材与帧位模型换代） |
| 素材包 | v3.0.0-v4 | 视频采样 32 帧资产（6 主题 × 32 帧 + GIF） |
| 文档版本 | system_architecture v2.0 | 本文档，supersedes v1.0（已归档） |

> 引用链：设计动议 [analysis/research_32frame_adoption_v2.md](../analysis/research_32frame_adoption_v2.md)（status: adopted）· POC 结论与证据 [analysis/poc_32frame_adoption/README.md](../analysis/poc_32frame_adoption/README.md)（机器判据全过 + 盲评定案）· as-built 现状 [archive/system_architecture_v1.0_20261220.md](archive/system_architecture_v1.0_20261220.md)

## 目录

- [1. 设计概述](#1-设计概述)
- [2. 交互原理](#2-交互原理)
- [3. 情绪主题映射设计](#3-情绪主题映射设计)
- [4. 行为层设计：JitterLoop 定案](#4-行为层设计jitterloop-定案)
- [5. 素材方案与应用计划](#5-素材方案与应用计划)
- [6. 降级与兜底设计](#6-降级与兜底设计)
- [7. Demo 与演示页面计划](#7-demo-与演示页面计划)
- [8. 实施路线](#8-实施路线)
- [9. 与 v1.0 架构的对应关系](#9-与-v10-架构的对应关系)

---

## 📋 文档概述

v0.3.0 是素材与行为层的 MAJOR 换代：抛弃「8 关键位 + 插值 + 46 短语拼接」的制造式真实感路线，改用**视频采样素材的天然内容真实感 + 轻扰动行为层**。核心取舍经 POC 三臂（B1 JitterLoop / C 短语平移 / 守成 GIF 循环）盲评裁决：守成的连贯性最好但长时间看穿帮，B1 的扰动打散可预测性但跳变幅度过宽时有跳帧感，C 的短语拼接观感最差。定案形态取两者长板：**守成式连贯循环为基线，叠加收窄后的 B1 扰动（窄跳变 + 停顿 + 速率）**；GIF 保留为无 JS / 降级场景的兜底档。情绪响应链路（消息 → 识别 → 主题切换）全部保留并系统性增强 6 主题的映射词表。

## 1. 设计概述

### 1.1 设计目标

1. **情绪辨识度**（issue #4）：6 主题在素材内容层天然可辨（视频表演采样，非关键位插值），在识别层词表扩充后覆盖真实语料的主要表达。
2. **真人感**：连贯循环不穿帮（POC 实证守成路径连贯性最优），扰动打散精确循环的可预测性（POC 实证 B1 路径扰动可感知）。
3. **零依赖交付不变**：单文件 `xiaodai.js` + 素材目录，无构建工具、无第三方库。

### 1.2 设计依据（POC 结论引用）

| 判据 | 结果 | 对设计的输入 |
|---|---|---|
| 素材规格 / 连续性 / 体积（H1/H2/H5） | 全过 | 相邻 IoU min 0.9584、环接 min 0.9502、WebP 2.31MB/6 主题 |
| 行为层机器断言（B1 17/17 / C 29/29） | 全过 | 两套运行时骨架均工程可行 |
| 盲评（H12） | B1 窄跳变档 + 守成组合定案 | C 出局；B1 默认幅度收窄至 ±(2..3) |
| 识别词表盲评反馈 | overwhelmed 原词表过窄 | 6 主题词表全面增强（§3） |

## 2. 交互原理

对外 API 只保留响应层三入口：`reactToMessage(text)`（消息驱动）、`request({ emotion })`（业务直驱，等边界切换）、`setEmotion(emotion)`（立即切换，接受视觉跳变代价）。链路是「识别 → 映射 → 行为层响应」三段：

**图 1　消息情绪响应时序**

```mermaid
sequenceDiagram
    participant U as 业务方/用户
    participant R as 响应层 ReactionBot
    participant C as 识别器 classifyMessage
    participant B as 行为层 JitterLoop
    participant S as 素材层 sheet/GIF

    U->>R: reactToMessage(text)
    R->>C: classify(text)
    Note over C: 规则链逐主题匹配<br/>score = 词长 + 主题位次权重
    C-->>R: { emotion, matched, score }
    R->>R: request({ emotion }) 置 pending<br/>（后写覆盖先写，§9 排队语义保留）
    R->>B: 等待主题切换边界
    Note over B: 播到下一个 top-8 高稳定帧<br/>（预载完成则零等待落地）
    B->>S: 换 sheet（或 GIF src）
    S-->>B: 新主题帧 1 起播（跨主题锚点）
    B-->>R: emotion / reaction 事件
    R-->>U: 事件回调（可监听 frame/jump/pause/emotion/reaction）
```

要点：

- **边界切换不跳帧**：`request` 在行为层播到主题的 top-8 高稳定帧时才落地（GIF 档在预载 decode 完成后原子切换）；帧 1 是实测跨主题锚点（成对 IoU 0.874~0.961）。
- **排队语义**：同 tick 多次 `request` 后写覆盖先写，被覆盖目标不产生中间切换（issue #2 回归项保留）。
- **可插拔识别器**：`persona.classifier` 整体覆盖默认规则链（产品可接自己的模型/词典）。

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

### 3.2 规则表与消歧机制（v0.3.0 增强版）

匹配评分：`score = 匹配词长 + 主题位次权重`，位次权重 apologizing(5) > overwhelmed(4) > confused(3) > working(2) > answering(1)——认错类最不可误判故权重最高。多主题同时命中取高分；无命中回 waiting。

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

**v0.3.0 词表增强**（POC 后全主题审视；本地实测 41 真实场景 83% 漏报驱动第二轮全主题扩充，定稿版）：

| 主题 | 增强内容 |
|---|---|
| apologizing | + 我错了/我的错/错在我/搞错了/弄错了/写错了/说错了/打错了/发错了/看错了/记错了/走错了/想错了/漏了/误会了/这锅我背/失手/是我问题/打扰了/失礼/冒昧 |
| overwhelmed | 扩至 60+ 词条：POC 冻结版（疲惫/好累/心累/无语/服了/麻了/裂开/破防/无奈/唉/叹气/摆烂/躺平/烦死/烦躁/心态崩…）+ 第二轮（扛不住/撑不住/绷不住/忙死/太忙/忙不过来/一堆事/活太多/困死/困了/没睡/要疯/疯了/头大/头秃/发愁/愁死/内卷/卷不动/加班/996/想辞职/不想上班/干不完/心力交瘁/精疲力尽/吃不消/burnout/exhausted/swamped…）；高危单字（累/烦/难/忙/困）刻意不收 |
| confused | + 没明白/没听懂/没懂/没看懂/看不懂/搞不懂/搞不明白/咋/啥/啥意思/啥情况/什么意思/什么情况/什么鬼/什么玩意/纳闷/费解/疑问/为什么/为何/如何/怎么回事/怎么弄/怎么用/怎么办/怎么搞/怎么回 |
| working | + 文档/需求/数据/bug/fix/上线/迭代/测试/优化/重构/联调/评审/review/合并/提测/跟进/翻译/搜一下/找一下/查一下/看一下/看下/过一下/统计/记录/归档/备份/导出/导入/配置/环境/服务/接口/日志/安装/升级/更新/发版/提交/commit/push/重启/启动/检查/部署/发布/打包/整理/排期/推进 |
| answering | + 请问/介绍/解释/回答/告诉我/帮我/说说/讲讲/聊聊/讲解/说明/咨询/问一下/问个/问下/总结一下/怎么说/科普 |
| waiting | 兜底 + 显式待机词：等等/等一下/等会/等会儿/稍等/先这样/先到这/就这样吧/就这样了/没事/没事了/不用了/待机/待命/下班/休息/暂停 |

高危单字消歧原则（铁律）：**歧义单字不进词表**——「错」（不错）、「累」（累加）、「烦」（麻烦）、「难」（好难）、「忙」（帮忙）、「困」（困难）必须以双字以上词组收词，防规则误抢；纯语气/方言单字（咋/啥/唉）无歧义可收。实测守界：「今天天气不错」「累加一下数据」「麻烦你帮我看下」「这题好难啊」「帮个忙呗」均不落 overwhelmed/apologizing。

**实测接受边界**（多主题命中时按评分裁决，以下为低频场景的有意取舍）：

- 「如何优化性能」「问一下这个怎么用」→ confused（求解释词「如何/怎么用」位次权重高于任务词「优化」，求解释优先）
- 「统计加班数据」→ overwhelmed（「加班」4+5=9 > 「统计」2+3=5，加班强度语义优先）
- 「没事找事」→ waiting（显式待机词「没事」命中，兜底主题无视觉伤害，接受）

### 3.3 回归判据

词表任何变更后跑 `verify.mjs` §6（识别断言）+ POC 的两臂 smoke（命中词全中 + 误报反例全不中），新增词必须成对提交：1 个命中样例 + 1 个不误抢反例。第二轮扩充已验证：45 真实场景样本两臂全命中且输出一致，高危守界反例全不误抢，`verify-b1.mjs` 17/17（断言 f 的 matched 期望随词表同步：语义词「什么意思」先于标点「？」命中）。

## 4. 行为层设计：JitterLoop 定案

### 4.1 定案参数（POC 反馈推导）

| 参数 | 定案值 | 依据 |
|---|---|---|
| 基础帧时长 | 156ms/帧（32 帧顺序环播） | 视频采样帧率还原（5s/32 帧） |
| 速率扰动 | 每轮 ±8%（环接点采样） | H6 机器断言过、盲评无负反馈 |
| 跳变概率 p_jump | 0.25 | 盲评「可感知」认可档 |
| 跳变幅度 | **±(2..3)，上限可调 `jumpMax`（0~1=关闭）** | 盲评 ±10 档有跳帧感 → 收窄；守成连贯性认可 → 幅度近相位兜底内容差 |
| 凝视停顿 | p_pause=0.15，仅 top-8 高稳定帧，300~900ms | 无负反馈，保留 |
| 主题切换边界 | top-8 帧 + 新主题帧 1 锚点 | 实测锚点 IoU 0.874+ |
| liveliness | 1.0 默认，线性门控三类扰动 | H6 语义保留 |

**图 3　JitterLoop 状态机（定案版）**

```mermaid
stateDiagram-v2
    [*] --> 环播
    环播 --> 跳变: 到达稳定帧且 rng < p_jump×liveliness
    跳变 --> 环播: 相位瞬移至 ±(2..3) 内稳定帧
    环播 --> 凝视停顿: 到达 top-8 帧且 rng < p_pause×liveliness
    凝视停顿 --> 环播: 停 300~900ms 后继续
    环播 --> 主题切换: pending 存在且到达 top-8 边界
    主题切换 --> 环播: 换 sheet，新主题帧 1 起播
```

注：图 3 相比 proposal 图 2 的差异——跳变落点从「稳定帧近相位 ±(2..10)」收窄为定案幅度 ±(2..3)；「稳定帧」在 0.95 阈值下退化为全集（POC 实测），因此跳变约束实际由幅度承载，top-8 只用于停顿与切换边界。

## 5. 素材方案与应用计划

### 5.1 素材构成（v0.3.0 双档）

| 档 | 资产 | 规格 | 用途 |
|---|---|---|---|
| 主档 | WebP sheet ×6 | 5120×728（2 行 × 16 帧），q88，2.31MB/6 主题，alpha 全保留 | B1 行为层逐帧寻址 |
| 兜底档 | GIF ×6 | 320×364，5s 精确循环，4.48MB/6 主题，1-bit alpha | 无 JS 直挂 / 降级 / 守成运行时 |

**图 4　素材结构与流转**

```mermaid
flowchart LR
    V[素材包 v3.0.0-v4<br/>视频采样 32 帧 + GIF] --> T[tools/import_v3_assets.py<br/>校验→稳定帧表→2 行 sheet→manifest 片段]
    T -->|主档| W[WebP sheet ×6<br/>2.31MB, q88]
    T -->|数据| D[stable_frames.json<br/>逐帧稳定度 + top-8]
    V -->|兜底素材包自带| G[GIF ×6]
    W --> B[B1 JitterLoop 运行时]
    G --> F[守成运行时 / 无 JS 直挂]
    D --> B
```

### 5.2 应用计划（v0.3.0 实施 Story 的素材序）

1. `import_v3_assets.py --src <素材包> --out <包根>` 产 sheet + stable_frames.json + manifest 片段（幂等，写后自检掩码 IoU=1.0）
2. `manifest.json` 升 v3 单档：6 主题 × 32 帧，`frame.layout = {rows:2, cols:16}`，每主题 `duration_ms=156`
3. 主包 `src/` 行为层正式化：B1 运行时（POC demo 原型 → `src/xiaodai-agent.js` 2 行寻址 + `src/xiaodai-reaction-bot.js` JitterLoop 替换短语编排；46 短语与 CADENCE 移出主链路归档）
4. `tests/verify.mjs` 适配（H10 已证 29/29 可全绿；断言按 §4 参数更新）
5. 发布档：min 档带 sheet；bot 档带 sheet + GIF 兜底说明；守成运行时以 `xiaodai-fallback` 形态进 tools/ 供降级场景
6. 素材准入门槛（替代 v1.0 不变量 3 的适用面）：任何新素材过 `import_v3_assets.py` 校验——逐帧规格、相邻 IoU ≥0.95、环接 IoU ≥0.94

### 5.3 素材管线边界（重要）

v3 素材为**视频时间采样**，非插值生成，**不经 v4 稳定化与 fix_alpha 管线**（v1.0 素材链路的 ③~⑦ 对视频素材不适用）；插值类新素材仍走旧管线不变。`build.py` 重写 manifest 丢帧位主题的坑在 v0.3.0 实施时规避：实施期不跑 build.py（素材不经它进包）。

## 6. 降级与兜底设计

**图 5　降级链**

```mermaid
flowchart TD
    A[浏览器支持 WebP + JS 可用] -- 是 --> B[B1 JitterLoop + WebP sheet<br/>主档]
    A -- 否/降级 --> C{JS 可用但 WebP 不支持?}
    C -- 是 --> D[GIF + 守成运行时<br/>预载零闪白 + 响应层完整]
    C -- 否 --> E[GIF 直挂 img<br/>无 JS 纯素材兜底]
    B -.识别人无命中.-> F[waiting 兜底主题]
    D -.识别人无命中.-> F
    E -.无识别能力.-> G0[静态循环，主题由宿主页面选择]
```

兜底语义分层：素材降级（WebP→GIF）不损失情绪响应能力；无 JS 场景才损失识别层（宿主直挂 GIF 表达单一主题）。GIF 硬边（1-bit alpha）在深色背景可见——文档注明「深底场景建议主档」，浅底场景兜底档观感可接受（POC H8 盲评方向性认可）。

## 7. Demo 与演示页面计划

v0.3.0 定案后 demo 从「三臂盲评」转为「定案展示」（本轮已实施）：

| 页面 | 定案内容 |
|---|---|
| `demo/arm-b1/index.html` | **主演示**：JitterLoop 定案参数（`jumpMax` 默认 3），词表 v0.3.0 增强版，页内滑杆实时调参 |
| `demo/arm-fallback/index.html` | **兜底演示**：GIF 循环 + 响应层完整能力（预载/排队/事件），词表同步增强 |
| `demo/arm-c/` | 保留目录与文件（POC 证据归档），demo README 标注「已出局，仅供裁决追溯」 |
| `demo/README.md` | 从盲评指引改为 v0.3.0 demo 使用说明（主档/兜底两页 + 参数语义） |

## 8. 实施路线

| Story | 内容 | 判据 |
|---|---|---|
| S1 素材落包 | §5.2 步骤 1~2（sheet + manifest v3 档） | import 工具自检全过 + verify §2 |
| S2 运行时正式化 | §5.2 步骤 3（src/ B1 化）+ 46 短语归档 | `build && verify` 全绿（29 项断言按定案参数重写） |
| S3 响应层词表 | §3.2 词表进 `src/` 识别器 | verify §6 + smoke 成对样例 |
| S4 发布档 | §5.2 步骤 5 | `tools/release.py --zip` 自检全过 |
| S5 demo 演示页 | 主仓 `index.html`/`preview-reaction-bot.html` 切 v3 素材 + B1 运行时 | 浏览器实测三入口（消息/按钮/降级） |

依赖序 S1→S2→S3→（S4 ∥ S5）。全部完成后 `xiaodai.js` VERSION=3.0.0，README 版本历史记 v0.3.0（issue #4 闭环）。

## 9. 与 v1.0 架构的对应关系

| v1.0 不变量/机制 | v2.0 状态 |
|---|---|
| 不变量 1：帧序相邻差 ≤1 | **重定义**：顺序环播保持 ≤1；跳变是唯一例外，受 `jumpMax` 幅度约束且落点 ∈ 稳定帧（POC 断言 b/h 保证） |
| 不变量 2：8 关键位（偶数位） | **失效**：视频素材无关键位语义。新机制：top-8 高稳定帧承载停顿与切换边界（stable_frames.json 派生） |
| 不变量 3：插值过 v4 + fix_alpha | **适用面收窄**：仅插值类素材；视频采样素材走 import 工具校验准入（§5.3） |
| 46 短语 + CADENCE 编排 | **出局**（盲评 C 臂否定），归档于 v1.0 文档与 git 历史 |
| classifyMessage 5 规则 | **保留骨架，词表全主题增强**（§3.2），可插拔覆盖不变 |
| request/reactToMessage 排队语义 | 保留（issue #2 回归断言不动） |
| manifest 唯一事实来源 | 保留，v3 单档结构（`frame.layout` 新增字段） |

---

*本文档由 proposal v2（adopted）+ POC 证据目录驱动成文；实施 Story（§8）完成后升版为 as-built 并归档本文档。*
