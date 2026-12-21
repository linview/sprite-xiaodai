---
id: "STORY-2-01"
epic_id: "EPIC-2"
title: "v5 素材落包与门禁适配（4 idle GIF + manifest 10 主题 + verify_assets 参数化）"
description: "idle 系列 GIF 落工程 gif/ + manifest 6→10 主题（idle-blank 16 帧例外声明）+ 素材门禁按主题参数化并增补 4 条指纹基线"
status: "COMPLETED"
priority: "P1"
story_points: 2
assignee: "linview"
start_date: "2026-12-21"
target_date: "2026-12-21"
completed_date: "2026-12-21"
verified_by: "release.py 全链复跑门禁（预检 verify_assets 8/8）+ PM 证据核验"
verification_date: "2026-12-21"
verification_evidence: ["1de7e9a"]
dependencies: []
tags: ["v3.1.0", "assets", "gate"]
version: "1.0"
created_at: "2026-12-21"
updated_at: "2026-12-21"
---

# STORY-2-01: v5 素材落包与门禁适配

## 用户故事

作为产品方，我想要 4 个 idle 待机主题 GIF 进入交付包并通过素材门禁，以便后续运行时接入与 v3.1.0 发行有素材基座。

## 任务描述

素材源：`dist/xiaodai-v3.0.0-v5-assets.zip`（已解压 `dist/v3.0.0-v5-asset/`，主仓 gitignored 不入库）。

1. **GIF 落位**: `idle_32.gif` / `idle-sleepy_32.gif` / `idle-curious_32.gif` / `idle-blank_16.gif` 拷入工程 `gif/`；`frames*/` PNG 序列与 `.miora` 不落包。
2. **manifest 扩容**: `themes` 6→10；每主题沿用现有字段结构（id/label/en/frame_count/fps/loop/total_ms/gif），idle-blank 声明 `frame_count:16 / fps:8 / total_ms:2000 / gif:"gif/idle-blank_16.gif"`；idle 主题不声明 `webp_archive`（v5 无 WebP 留档，归档机制维持存量）。`frame` 全局段按标准档声明并注明 idle-blank 例外。
3. **门禁参数化**（`tests/verify_assets.py`）:
   - 命名约定 `{theme}_32.gif` → `{theme}_{frame_count}.gif`（按主题声明）
   - 帧数/时长/fps 校验从全局常量改为按主题声明值（容差沿用 ±200ms）
   - `POC_BASELINE_SHA256` 增补 4 条 idle 指纹（v3.1.0 冻结，2026-12-21 实测）
   - WebP 留档校验改为仅对声明了 `webp_archive` 的主题生效（idle 跳过不报缺失）
   - manifest 自洽的 `version == '3.0.0'` 断言 → `'3.1.0'`
4. **存量不动**: 6 主题 GIF、存量指纹、WebP 留档零改动（v5 实测逐字节一致）。

### idle 指纹基线（2026-12-21 实测冻结）

| theme | sha256 |
|---|---|
| idle | `91a457df7b67752ac777fd0e4145afbebcd16a192f769e361fc091679d0e52ad` |
| idle-sleepy | `636b3286b76d359dc5b8eba3a1bc9e17cd982e791fee19f9b23d61090d90744f` |
| idle-curious | `0ef1f10984e524cc5a383253f1fe3d47e44014215ffef1d5ecf950c5ad4eb5a3` |
| idle-blank | `5cdb221b5c963c105e9d66ce6b4c4dcfeba681bd73431074ac68f11afa260530` |

## 验收标准

### 功能标准

- [x] 工程 `gif/` 含 10 张 GIF，4 张新增与上表指纹逐字节一致
- [x] `manifest.json` 10 主题元数据自洽（idle-blank 16 帧/8fps/2000ms 例外正确声明）
- [x] `python3 tests/verify_assets.py` ALL PASS（项数/描述随 10 主题更新，任一失败 exit 1）
- [x] 存量 6 主题 GIF 与 WebP 留档字节零改动（`git status` 无涉及）

### 测试标准（按实现阶段）

- [x] **[UT]** verify_assets.py 全项通过：10 主题存在性/命名/尺寸/帧数（按主题声明）/逐帧时长（±200ms）/透明索引/sha256（10 条基线）/WebP（存量 6 主题）/manifest 自洽（v3.1.0）——ALL PASS 8/8（2026-12-21，commit 1de7e9a）

## 实施计划

- [x] Phase 1: GIF 拷贝落位 + sha256 复核（对照上表）
- [x] Phase 2: manifest.json 扩容（10 主题 + frame 段例外注记）
- [x] Phase 3: verify_assets.py 参数化改造 + 指纹增补 + 全项跑通

> 状态说明：UT 门禁全过后转 TESTING，终验挂 STORY-2-02 release 全链（release.py 预检复跑 verify_assets）后收口 COMPLETED。
>
> **收口记录（2026-12-21）**：STORY-2-02 发行适配中 `release.py --zip` 预检复跑 verify_assets ALL PASS 8/8，三档自检「GIF 字节一致」逐档复核 10 主题指纹——终验条件满足，转 COMPLETED。
