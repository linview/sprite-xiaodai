---
id: "STORY-2-02"
epic_id: "EPIC-2"
title: "idle 运行时接入、词表扩充与 v3.1.0 发行（THEMES + 待机词表 + 文档契约 + 三档发布）"
description: "Agent/Bot THEMES 扩容 10 主题 + 词表扩显式待机词（位次 answering>idle 系>waiting）+ 守界反例扩测 + build/demo/文档版本 v3.1.0 + release 三档与 GitHub Release"
status: "COMPLETED"
priority: "P1"
story_points: 3
assignee: "linview"
start_date: "2026-12-21"
target_date: "2026-12-23"
completed_date: "2026-12-21"
verification_evidence: ["1adcb9c", "906cf96", "61bc8ec"]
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
7. **发行**: `python3 tools/release.py --zip` 三档（min/bot 档裁剪清单含 idle 4 主题，交付档 manifest 不引用未打包文件）→ GitHub Release `v3.1.0`（Latest，min/bot 两 zip + sha256）。归档策略按 PR #7 精简裁定：releases/ 目录归档已废止，版本化交付统一由 GitHub Release 附件承载

## 验收标准

### 功能标准

- [x] 10 主题可直挂、可 `request({ emotion })` 原子切换；非法 emotion 回落 waiting 不变
- [x] 待机词实测触达（如「打哈欠」→ idle-sleepy、「发呆」→ idle-blank、「无聊」→ idle）且 45 存量场景回归全命中
- [x] 守界反例不误报（否定语境不落 idle-sleepy 等）
- [x] `reactToMessage` 返回五键契约与 `reaction`/`emotion`/`error` 事件协议零变更（存量断言不动）
- [x] `xiaodai.js` 头部版本 3.1.0，UMD 双端可用
- [x] 三档发布自检全过；GitHub Release [v3.1.0](https://github.com/linview/sprite-xiaodai/releases/tag/v3.1.0)（Latest）已发布：min/bot 两 zip + sha256 附件，资产字节数与本地产物逐一致（min 7,683,740 / bot 7,751,179）（归档按 PR #7 策略由 GitHub Release 承载）

### 测试标准（按实现阶段）

- [x] **[UT]** `node tests/verify.mjs` 全项通过——ALL PASS 45/45（57 场景 + 守界 10 条 + idle 位次/词长/寻址断言；2026-12-21，commit 1adcb9c，历史重写前 30c9f5e）
- [x] **[API]** Node `require('./dist/release-min/xiaodai.js')` 冒烟：THEMES 10 项、待机词五键返回（sleepy/idle 命中 + 守界 waiting）、版本 3.1.0——SMOKE PASS（2026-12-21）
- [x] **[E2E]** headless Chrome 探针 11/11 ALL PASS（2026-12-21，/tmp/e2e_v310 临时探针不入库）：idle 直挂轮询落位 / idle-blank `_16.gif` 寻址 / 消息驱动切 idle-sleepy→idle-blank / 暖机后同步切换 / 守界「不困」「睡不着」→ waiting
- [x] **[UAT]** release 三档自检逐档过（边界干净 / 10 主题 / GIF 字节一致 / Node 冒烟）——重定基后重跑：min zip 7.33 MB / bot zip 7.39 MB / full zip 9.78 MB（2026-12-21，commit 906cf96；Pages 部署 CI success）

## 实施计划

- [x] Phase 1: THEMES 扩容 + 词表扩充 + verify.mjs 扩测跑通
- [x] Phase 2: build VERSION / demo 页 / 文档契约同步（对照源码逐字复核）
- [x] Phase 3: release.py 三档 + GitHub Release v3.1.0（Latest + RELEASE notes，PR #8 合并 61bc8ec 后发布）
