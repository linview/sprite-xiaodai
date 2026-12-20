---
id: "EPIC-1"
title: "v0.3.0 守成 GIF 交付（issue #4 闭环）"
description: "终裁守成方案落地：GIF 按主题播放 + 响应层正式化 + 发布档与演示页，v0.3.0 交付 3.0.0"
status: "COMPLETED"
priority: "P1"
layer: "CROSS_LAYER"
owner: "linview"
start_date: "2026-12-20"
target_date: "2026-12-22"
completed_date: "2026-12-20"
stories:
  - "STORY-1-01"
  - "STORY-1-02"
dependencies: []
tags: ["v0.3.0", "gif-delivery", "issue-4"]
version: "1.1"
created_at: "2026-12-20"
updated_at: "2026-12-20"
---

# EPIC-1: v0.3.0 守成 GIF 交付（issue #4 闭环）

## 概述

**Epic 目标**: 将 POC 终裁的守成交付形态（GIF 按主题播放 + 响应层工程化）正式化为主包 v3.0.0 交付，闭环 issue #4 的情绪辨识度目标。

**业务价值**: 交付「单文件 JS + 6 主题 GIF」的零依赖情绪 Sprite，识别词表经 41 场景实测增强全命中，对外接口协议（design v3.0 §4）成为稳定契约。

**范围**: 素材落包、运行时正式化、发布档、演示页。**不含**行为层（JitterLoop 已终裁挂起，素材 WebP/PNG 保留库内待后续）。

## 背景

**问题陈述**: v2.0.x 的 8 关键位插值 + 46 短语拼接存在情绪辨识度不足（issue #4）；v0.3.0 视频采样素材经三臂 POC 盲评，行为层（程序帧驱动）终裁抽帧/跳帧无解出局。

**机会**: 守成响应层已在 POC 完整工程化验证（UMD 双端/预载零闪白/排队/事件/可插拔识别器），正式化是移植而非新研。

## Story 列表

- [x] STORY-1-01: 素材与运行时正式化（GIF 落包 + 守成运行时进 src/ + 词表 + verify 适配）
- [x] STORY-1-02: 发布档与演示页（release 适配 + 主仓 demo 切换 + 版本历史）

### 精简映射（design v3.0 §8 原五 Story → 本 Epic 两 Story）

| design §8 原拆解 | 精简去向 | 理由 |
|---|---|---|
| S1 素材落包 | STORY-1-01 | GIF 素材字节已在 POC 验证，落包与运行时同一批验收 |
| S2 运行时正式化 | STORY-1-01 | 守成运行时一体化携带词表，无独立拆分必要 |
| S3 响应层词表 | STORY-1-01 | 词表已定稿（45/45 实测），随运行时进 src/，非独立工作 |
| S4 发布档 | STORY-1-02 | 发布管线已有，适配 GIF 档 |
| S5 demo 演示页 | STORY-1-02 | 与发布同批演示，天然合并 |

## 排期（甘特）

```mermaid
gantt
    title EPIC-1 精简排期（2026-12-20 终裁 → 12-22 交付）
    dateFormat YYYY-MM-DD
    section EPIC-1 守成 GIF 交付
    STORY-1-01 素材与运行时正式化 :s101, 2026-12-20, 1d
    STORY-1-02 发布档与演示页 :s102, after s101, 1d
    里程碑：v3.0.0 交付（issue #4 闭环） :milestone, m1, 2026-12-22, 0d
```

## 验收标准（Epic 级）

- [x] 两 Story 全部 COMPLETED（AC 100% 签字 + 验证证据入库）
- [x] `node tools/build.mjs && node tests/verify.mjs` 全绿（适配后断言，42 项；QA 两轮独立复跑全绿）
- [x] `python3 tools/release.py --zip` 自检全过（pyenv 3.11.13 环境，三档自检）
- [x] 浏览器实测三入口：消息驱动 / 主题按钮 / 无 JS 直挂（headless Chromium E2E 18/18；QA 22 项复现）
- [x] README 版本历史记 v0.3.0，issue #4 评论闭环（Release v3.0.0 Latest @ main `6340a15`，issue #4 评论闭环后 CLOSED）
- [x] POC 临时产物清理完成（六项 `git rm`；字节基线升级 `POC_BASELINE_SHA256` 指纹常量门禁不降级；保留基线在库）

## 风险与缓解

| 风险 | 影响 | 概率 | 缓解措施 |
|---|---|---|---|
| `build.py` 重写 manifest 丢 GIF 档（CLAUDE.md 已知坑） | 高 | 高 | 实施期素材不经 build.py 进包；跑后必查 manifest 版本字段 |
| `tests/verify.mjs` 写死常量（FRAME_COUNT=16、短语数 46） | 中 | 高 | STORY-1-01 显式适配项，断言随守成形态重写 |
| GIF 素材字节损坏（POC 期 apologizing 0 字节先例） | 高 | 低 | 落包 sha256 逐文件校验（POC 字节已验证基线） |
| 全局名兼容争议（新构造器 vs 沿用 XiaodaiReactionBot） | 中 | 中 | STORY-1-01 决策已预注册：沿用主包全局名保持旧接入零改动 |

## 参考资料

- [设计文档 system_architecture_v3.0](../../design/system_architecture_v3.0.md)（§4 对外接口协议 / §8 实施路线）
- [POC 结论报告](../../analysis/poc_32frame_adoption/README.md)（终裁 §七 / 运行时蓝本 arm-fallback）
- [GitHub issue #4](https://github.com/linview/sprite-xiaodai/issues/4) · [PR #3](https://github.com/linview/sprite-xiaodai/pull/3)

---

**创建日期**: 2026-12-20
**维护者**: linview
**相关 Story**: STORY-1-01 · STORY-1-02
