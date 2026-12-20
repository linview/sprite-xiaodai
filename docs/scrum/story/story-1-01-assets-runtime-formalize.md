---
id: "STORY-1-01"
epic_id: "EPIC-1"
title: "素材与运行时正式化（GIF 落包 + 守成运行时进 src/ + verify 适配）"
description: "GIF 6 主题落包 + POC 守成运行时移植 src/ 主链路（满足 design v3.0 §4 协议）+ 词表 v0.3.0 + tests/verify.mjs 适配"
status: "COMPLETED"
priority: "P1"
story_points: 3
assignee: "linview"
start_date: "2026-12-20"
target_date: "2026-12-21"
completed_date: "2026-12-20"
verified_by: "QA 独立对抗验收（Agent）"
verification_date: "2026-12-20"
verification_evidence: ["a54fad6", "f329e1b"]
dependencies: []
tags: ["v0.3.0", "runtime", "wordlist"]
version: "1.2"
created_at: "2026-12-20"
updated_at: "2026-12-20"
---

# STORY-1-01: 素材与运行时正式化

## 用户故事

作为接入方，我想要一个「单文件 JS + 6 主题 GIF 目录」的零依赖交付包，以便按 design v3.0 §4 接口协议接入产品并获得消息驱动的情绪切换。

## 任务描述

把 POC 守成运行时（`docs/analysis/poc_32frame_adoption/demo/arm-fallback/xiaodai-fallback.js`，已双端验证）正式化为 v3.0.0 主交付，合并 design §8 原 S1+S2+S3：

1. **GIF 素材落包**：6 主题 `{theme}_32.gif` 落包内素材目录（POC `demo/arm-fallback/assets/gif/` 字节已验证），sha256 逐文件校验。
2. **manifest.json 升 v3 GIF 档**：6 主题直挂模式（`sheet` 寻址字段按 GIF 档标注），WebP/PNG 登记留档位；版本 3.0.0 与 `tools/build.mjs` VERSION 对齐。
3. **守成运行时进 src/ 主链路**：
   - `src/xiaodai-reaction-bot.js`：识别器 + 响应层（预载/排队/事件）按 §4 协议重写，词表用 §3.2 定稿版
   - `src/xiaodai-agent.js`：GIF 直挂形态（预载缓存 + 原子换 src），无帧驱动逻辑
   - **全局名决策（design §4.1 预注册项，本 Story 显式记录）**：沿用主包全局名 `XiaodaiReactionBot` / `XiaodaiAgent`，旧接入零改动；构造签名以主包 v2.0.x 为基线兼容映射（`basePath` / `theme` / `persona.classifier` 均有对应物），差异点在实施 PR 里列明
   - `src/demo/*` 演示脚本同步切守成形态
4. **tests/verify.mjs 适配**：移除 46 短语/CADENCE/16 帧断言，新增识别词表断言（§3.2 定稿 + 守界反例）+ 预载/排队/事件协议断言（POC verify 双端 smoke 蓝本）；写死常量（FRAME_COUNT=16、短语数 46）随之清理。

## 验收标准

### 功能标准

- [x] 6 主题 GIF 落包且 sha256 与 POC 验证基线一致（`gif/{theme}_32.gif` ×6，落包时逐文件对照 POC `demo/assets/gif/` 基线，全一致；QA 独立复算 6/6 逐字节一致）
- [x] `manifest.json` v3 GIF 档 + 版本号与 build.mjs 两处一致（两处均 3.0.0；verify.mjs §1/§2 断言守门）
- [x] `xiaodai.js` UMD 挂载满足 §4.1：浏览器全局直挂构造器（非命名空间）、Node 命名空间导出（verify §1：`XiaodaiReactionBot` 全局挂载 + `module.exports` 命名空间）
- [x] `reactToMessage` / `request` / `setEmotion` / `on` / `off` / `getState` / `destroy` 按 §4.3 语义可用，`preloader.ready` 暖机可用（verify §6-§9 逐项断言；`setEmotion` = `request` 别名）
- [x] 识别词表 = §3.2 定稿版（60+ overwhelmed 词条、高危单字不收）（verify §3 45 场景全命中 + §4 守界反例 6 条不误抢）
- [x] 旧接入兼容：`new XiaodaiReactionBot(el, { basePath, theme })` 形态不破坏（verify §7 v2 独有 options 宽容吸收不报错）

### 测试标准（按实现阶段）

- [x] **[UT]** Node 双端 smoke 全绿：UMD 挂载 / 构造 / 方法链式 / 事件载荷字段 / 排队后写覆盖 / destroy 零事件 / 识别 45 场景样本 + 守界反例（蓝本：POC verify-round2 与 verify-b1 断言集）（`node tests/verify.mjs` ALL PASS 41/41）
- [x] **[SIT]** `node tools/build.mjs && node tests/verify.mjs` 全链全绿（构建 3 产物 + 41 项全绿；demo JS `node --check` 语法冒烟过，浏览器 E2E 归 STORY-1-02）

## 实施计划

### Phase 1: 素材与 manifest

**任务**：
- [x] GIF 6 主题落包 + sha256 校验清单
- [x] manifest v3 GIF 档 + 版本对齐

### Phase 2: 运行时移植与断言

**任务**：
- [x] src/ 守成运行时重写（§4 协议逐条满足；demo 脚本同步切守成形态）
- [x] tests/verify.mjs 断言适配（词表/协议/守界）

**预期产出**：`xiaodai.js` 3.0.0 + verify 全绿 + 双端 smoke 证据（已达成：`node tests/verify.mjs` ALL PASS 41/41）

## 验证证据（2026-12-20）

- 实现 commit：`a54fad6`（feat(runtime): v3.0.0 守成 GIF 档运行时正式化，20 文件）；验收修复 commit：`f329e1b`（ISSUE-20261220-001 D1/D2/D3）
- `node tests/verify.mjs` → **ALL PASS passed=42 failed=0**（9 节：bundle 导出 / manifest 结构 / 词表 45 场景 / 守界反例 8 条 / 可插拔识别器 / Preloader 协议 / Bot 构造与方法链 / 排队后写覆盖 / destroy 与 error 路径）
- `node tools/build.mjs` → xiaodai.js 21.0 KB + index.html 49.4 KB + preview-reaction-bot.html 17.0 KB，产物无未替换占位符、字节级可复现
- GIF sha256 对照 POC 基线（`docs/analysis/poc_32frame_adoption/demo/assets/gif/`）逐文件一致（QA 独立复算同结论）
- demo JS（home.js / bot.js / router.js）`node --check` 语法冒烟通过；「小戴」文案用字核对无「小黛」残留
- **QA 对抗验收结论 PASS with notes**（独立 Agent，探针 37 词表 + 30 协议断言）：8/8 AC 独立复核属实；三项发现已闭环为 ISSUE-20261220-001 并在 `f329e1b` 修复（词表裸「急」误报 / reactToMessage 缺 from 契约键 / tests/README 断言面脱节），修复后 42/42 全绿 + QA 复验探针 4/4；不修复记档项（英文子串误报 / 事件顺序 / 首命中语义）见 issue 文件

## 依赖关系

- 依赖 Story：无（本 Epic 首个）
- 被依赖 Story：STORY-1-02（发布与演示依赖本 Story 运行时）

## 风险与缓解

| 风险 | 影响 | 概率 | 缓解措施 |
|---|---|---|---|
| build.py 重写 manifest 丢 GIF 档 | 高 | 高 | 素材不经 build.py 进包；跑后核对版本字段 |
| verify.mjs 旧断言残留（16 帧/46 短语） | 中 | 高 | 适配清单在任务描述第 4 条显式列出 |
| 全局名兼容遗漏（旧 options 字段） | 中 | 中 | 以 v2.0.x options 基线逐一映射，差异点 PR 列明 |

## 参考资料

- [设计文档 §4 对外接口协议](../../design/system_architecture_v3.0.md) · [§3.2 词表](../../design/system_architecture_v3.0.md)
- [POC 运行时蓝本](../../analysis/poc_32frame_adoption/demo/arm-fallback/xiaodai-fallback.js) · [POC 结论 §七 终裁](../../analysis/poc_32frame_adoption/README.md)
- [Epic-1](../prd/epic-1-v030-gif-delivery.md)

---

**创建日期**: 2026-12-20
**维护者**: linview
**相关 Epic**: EPIC-1
