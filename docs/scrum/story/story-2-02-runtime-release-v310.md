---
id: "STORY-2-02"
epic_id: "EPIC-2"
title: "idle 运行时接入、词表扩充与 v3.1.0 发行（THEMES + 待机词表 + 文档契约 + 三档发布）"
description: "Agent/Bot THEMES 扩容 10 主题 + 词表扩显式待机词（位次 answering>idle 系>waiting）+ 守界反例扩测 + build/demo/文档版本 v3.1.0 + release 三档与 GitHub Release"
status: "TODO"
priority: "P1"
story_points: 3
assignee: "linview"
start_date: "2026-12-22"
target_date: "2026-12-23"
dependencies:
  - "STORY-2-01"
tags: ["v3.1.0", "runtime", "classifier", "release"]
version: "1.0"
created_at: "2026-12-21"
updated_at: "2026-12-21"
---

# STORY-2-02: idle 运行时接入、词表扩充与 v3.1.0 发行

## 用户故事

作为产品方，我想要 idle 待机主题在运行时可直挂、可被消息词表触达，并拿到 v3.1.0 发布档（zip + GitHub Release），以便给产品提供待机场景形象。

## 任务描述

1. **THEMES 扩容**: `src/xiaodai-agent.js` 与 `src/xiaodai-reaction-bot.js` 的 `THEMES` 数组 6→10（追加 idle / idle-sleepy / idle-curious / idle-blank）；预载/原子切换逻辑零改动（GIF 档天然支持，`{basePath}{theme}_{frames}.gif` 寻址约定按 manifest 声明核对）。
2. **词表扩充（产品方已裁决：idle 进词表）**:
   - 新增待机词规则，位次插入 answering 之后、waiting 之前：`idle-sleepy > idle-curious > idle-blank > idle`，waiting 兜底位次不变
   - 词条全部双字以上词组（不变量 2：困/急/忙等高危单字不裸收）
   - 守界反例：「不困」「睡不着」「别打盹」「不想睡」类否定语境不得误报 idle-sleepy；「无聊」不得劫持 working 任务语境（tie-break 靠词长优先，与现评分规则一致）
3. **verify.mjs 扩测**: 45 场景回归全命中 + 新增 idle 触达场景与守界反例断言（项数增长，CLAUDE.md「42 项」描述同步改为实数）
4. **版本与构建**: `tools/build.mjs` `VERSION = '3.1.0'`；README badge / manifest version 同步
5. **demo 页**: 两个演示页主题按钮/选择器补 idle 4 主题（守成形态框架不动）
6. **文档契约**（不变量 3：门面文档逐字对照源码实测）:
   - `docs/使用文档.md`：主题表 6→10（含 idle-blank 16 帧/2s 例外）、词表说明补待机词、API 断言零变更复核
   - README：badge v3.1.0 + 版本历史记 v3.1.0 行
   - `docs/开发文档.md` 与 `docs/design/system_architecture_v3.0.md`：增补 v3.1 节（10 主题清单、idle-blank 16 帧例外、词表边界与位次、素材准入沿用 POC §八 指纹门禁流程）
7. **发行**: `python3 tools/release.py --zip` 三档（min/bot 档裁剪清单含 idle 4 主题，交付档 manifest 不引用未打包文件）→ GitHub Release `v3.1.0`（Latest，min/bot 两 zip + sha256）→ `releases/v3.1.0/` 归档入库

## 验收标准

### 功能标准

- [ ] 10 主题可直挂、可 `request({ emotion })` 原子切换；非法 emotion 回落 waiting 不变
- [ ] 待机词实测触达（如「打哈欠」→ idle-sleepy、「发呆」→ idle-blank、「无聊」→ idle）且 45 存量场景回归全命中
- [ ] 守界反例不误报（否定语境不落 idle-sleepy 等）
- [ ] `reactToMessage` 返回五键契约与 `reaction`/`emotion`/`error` 事件协议零变更（存量断言不动）
- [ ] `xiaodai.js` 头部版本 3.1.0，UMD 双端可用
- [ ] 三档发布自检全过；GitHub Release v3.1.0 资产 sha256 与 `dist/RELEASE.json` 一致；`releases/v3.1.0/` 归档

### 测试标准（按实现阶段）

- [ ] **[UT]** `node tests/verify.mjs` 全项通过（含 idle 触达 + 守界反例新增断言；词表场景总数、项数以输出为准同步文档）
- [ ] **[API]** Node `require('./dist/release-min/xiaodai.js')` 冒烟：THEMES 10 项、reactToMessage 待机词返回五键、destroy/error 协议不变
- [ ] **[E2E]** 浏览器实测 idle 直挂与消息驱动切换、暖机零闪白（探针沿用 STORY-1-02 headless 框架，轮询等落位不同步查）
- [ ] **[UAT]** 发布档解包三步接入可运行（min-bot 档 idle 主题可达）

## 实施计划

- [ ] Phase 1: THEMES 扩容 + 词表扩充 + verify.mjs 扩测跑通
- [ ] Phase 2: build VERSION / demo 页 / 文档契约同步（对照源码逐字复核）
- [ ] Phase 3: release.py 三档 + GitHub Release v3.1.0 + releases/ 归档
