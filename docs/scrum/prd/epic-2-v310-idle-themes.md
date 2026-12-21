---
id: "EPIC-2"
title: "v3.1.0 idle 待机主题增补（素材包 v3.0.0-v5 接入）"
description: "v5 素材包 4 个 idle 待机主题落包 + 词表扩充 + 发布三档，交付包 v3.0.0 → v3.1.0（MINOR）"
status: "COMPLETED"
priority: "P1"
layer: "CROSS_LAYER"
owner: "linview"
start_date: "2026-12-21"
target_date: "2026-12-23"
completed_date: "2026-12-21"
stories:
  - "STORY-2-01"
  - "STORY-2-02"
dependencies: []
tags: ["v3.1.0", "idle-themes", "assets-v5"]
version: "1.0"
created_at: "2026-12-21"
updated_at: "2026-12-21"
---

# EPIC-2: v3.1.0 idle 待机主题增补（素材包 v3.0.0-v5 接入）

## 概述

**Epic 目标**: 将素材包 v3.0.0-v5 的 4 个 idle 待机主题（idle / idle-sleepy / idle-curious / idle-blank）增补进守成 GIF 档交付，词表扩充显式待机词，发行交付包 v3.1.0。

**业务价值**: 待机场景（长时间无交互、助理空闲挂机）此前只能回落 waiting；idle 系列提供俏皮/困倦/好奇/发呆四种 45° 侧面待机表现，产品方可按场景挑选挂机形象。

**范围**: 4 张 GIF 落包、manifest 6→10 主题、素材门禁参数化（idle-blank 16 帧/2s 例外）+ 指纹基线增补、运行时 THEMES 扩容、词表扩待机词 + 守界反例、文档契约同步、发布三档 + GitHub Release v3.1.0（归档按 PR #7 精简裁定由 GitHub Release 承载，releases/ 目录归档已废止）。**不含**: WebP 留档增补（v5 包无 WebP，`webp_archive` 归档机制维持存量 6 主题不动）、v2 帧驱动管线（封存）。

## 素材包 v3.0.0-v5 盘点结论（2026-12-21 PM 实测）

| 项 | 实测结果 |
|---|---|
| 存量 6 主题 GIF | sha256 与 `POC_BASELINE_SHA256` **逐字节一致**（v5 纯冗余重发，不动不变量 1 存量指纹） |
| 新增 idle 主题 | 4 主题全部 320×364 / 透明索引 ✓ / 逐帧时长总和在容差内（32 帧档 4800ms、idle-blank 1920ms） |
| idle-blank 破约点 | 16 帧 / 2s / 125ms·帧⁻¹（125ms 取整后 120ms）——素材形态仍是 GIF 直挂，不触发 MAJOR；门禁 8 项中 5 项硬编码（32 帧 / 5000ms / 6.4fps / `{theme}_32.gif` 命名 / `version==3.0.0`）需按主题声明参数化 |
| 包内冗余物 | `frames32/` `frames16/` PNG 序列与 `.miora` 上游工具元数据不落工程包（工程 `gif/` 只收 GIF） |

## 定版决策（PM 裁定，2026-12-21 与产品方确认）

- **版本号 v3.1.0（MINOR）**：依据 `docs/发布SOP.md` §7「新主题/词表扩充 = minor」双重命中。产品方初提的 v3.0.1 不符判定表（patch = 无新能力），已对齐改判 v3.1.0。
- **idle 进词表**：扩充显式待机词（打哈欠/瞌睡/发呆等），位次插在 answering 与 waiting 之间，waiting 兜底语义不变；高危单字守界（不变量 2）对新词同样适用。

## 设计增补说明（不立 POC Story 的理由）

v3.0 design 定稿状态不受影响：对外接口协议（§4）零变更（THEMES 扩容是向后兼容），GIF 直挂形态已实证，idle-blank 16 帧仅为元数据参数差异、无未实证技术假设。design 文档以 v3.1 增补节记录主题清单/16 帧例外/词表边界（STORY-2-02 任务项），无需 analysis proposal / POC 流程。

## Story 列表

- [x] STORY-2-01: v5 素材落包与门禁适配（GIF 落位 + manifest 10 主题 + verify_assets.py 参数化 + idle 指纹基线）
- [x] STORY-2-02: idle 运行时接入、词表扩充与 v3.1.0 发行（THEMES + 待机词表 + 守界 + 文档契约 + 三档发布）

## 排期（甘特）

```mermaid
gantt
    title EPIC-2 排期（2026-12-21 ~ 12-23）
    dateFormat YYYY-MM-DD
    section EPIC-2
    STORY-2-01 素材落包与门禁适配 :s201, 2026-12-21, 1d
    STORY-2-02 运行时/词表/发行 :s202, after s201, 2d
    里程碑：v3.1.0 Release :milestone, m1, 2026-12-23, 0d
```

## 验收标准（Epic 级）

- [x] `node tests/verify.mjs` 与 `python3 tests/verify_assets.py` 全过（项数随 idle 扩测增长，以输出为准）——45/45 + 8/8 ALL PASS（2026-12-21）
- [x] 10 主题全部可直挂、可 `request({ emotion })` 原子切换（含 idle-blank 16 帧档）——E2E 探针 11/11 + min 档冒烟 PASS
- [x] 词表待机词实测命中 + 守界反例（「不困」「睡不着」类）不误报——57 场景 + 守界 10 条断言全过
- [x] `python3 tools/release.py --zip` 三档全过，GitHub Release [v3.1.0](https://github.com/linview/sprite-xiaodai/releases/tag/v3.1.0)（Latest）已发布：min/bot 两 zip + sha256 + RELEASE notes，归档按 PR #7 策略由 GitHub Release 承载（2026-12-21，PR #8 合并 61bc8ec）
- [x] 门面文档（使用文档/README）与源码实测逐字对照（不变量 3）——词表/主题表/寻址约定/API 断言按 src/ 与构建产物实测回填
