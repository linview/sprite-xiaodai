---
id: "STORY-1-02"
epic_id: "EPIC-1"
title: "发布档与演示页（release 适配 + 主仓 demo 切换 + 版本历史）"
description: "tools/release.py 适配 GIF 档三档组装 + 主仓 index/preview 页切守成形态 + README 版本历史记 v0.3.0，issue #4 闭环"
status: "COMPLETED"
priority: "P1"
story_points: 2
assignee: "linview"
start_date: "2026-12-20"
target_date: "2026-12-22"
completed_date: "2026-12-20"
verified_by: "QA 对抗验收（两轮 PASS with notes，独立 Agent）"
verification_date: "2026-12-20"
verification_evidence: ["1773478", "8b29bbb", "dac5507", "387e95c", "6340a15"]
dependencies:
  - "STORY-1-01"
tags: ["v0.3.0", "release", "demo"]
version: "1.4"
created_at: "2026-12-20"
updated_at: "2026-12-20"
---

# STORY-1-02: 发布档与演示页

## 用户故事

作为产品方，我想要拿到 v3.0.0 发布档（含可下载 zip 与演示页），以便在产品中接入守成 GIF 交付并对外发布。

## 任务描述

合并 design §8 原 S4+S5，在 STORY-1-01 运行时正式化完成后执行：

1. **发布档适配**：`tools/release.py` 预检与组装适配 v3 GIF 档（min 档 = JS + GIF 目录；bot 档加演示页；发布自检含 GIF 逐主题字节校验）；执行环境用 pyenv 3.11.13。
2. **主仓演示页切换**：`index.html` / `preview-reaction-bot.html` 切守成 GIF 形态（消息输入 / 主题按钮 / 事件 log 与 POC arm-fallback 页同框架）。
3. **文档与版本闭环**：README 版本历史记 v0.3.0（issue #4 闭环描述）；`docs/使用文档.md` 接入示例按 design §4.7 使用方式更新；GitHub Release v3.0.0 按 `docs/发布SOP.md` 流程出档。
4. **issue #4 闭环**：验收后 issue 评论附 v3.0.0 release 链接。
5. **POC 临时产物清理（Epic 收口尾巴，2026-12-20 裁决落档）**：STORY-1-01 运行时正式化合入后，清理 `docs/analysis/poc_32frame_adoption/` 被正式交付取代的临时产物——清理候选与保留基线见 [POC README §八](../../analysis/poc_32frame_adoption/README.md)（候选：arm-fallback demo / assets/gif 冗余副本 / arm-c 出局臂 / manifest_v3_fragment.json / stable_frames.json；基线：两份 README 结论报告、arm-b1 终裁归因存档、WebP sheets），边界按验收者拍板 `git rm` 执行，README §八 同步收口。

## 验收标准

### 功能标准

- [x] `python3 tools/release.py --zip` 预检/组装/自检全过，产出三档 + RELEASE.json
- [x] 主仓两演示页守成形态可用（消息驱动 + 主题按钮 + 事件 log）
- [x] README 版本历史含 v0.3.0 行；使用文档接入示例 = design §4.7
- [x] GitHub Release v3.0.0 发布，issue #4 评论闭环（Release @ main merge commit `6340a15`，Latest，资产 sha256 与 `dist/RELEASE.json` 一致；issue #4 闭环评论后 CLOSED）
- [x] POC 临时产物清理完成（保留基线仍在库，POC README §八 处置约定同步收口）

### 测试标准（按实现阶段）

- [x] **[E2E]** 浏览器实测三入口：消息驱动（reactToMessage）/ 主题按钮（request）/ 无 JS 直挂（纯 img）全可用、切换零闪白（暖机后）——headless Chromium 探针 18/18 ALL PASS（2026-12-20，含契约四键 / 排队后写 / 预载协议 / v2 Planner 负向断言）
- [x] **[UAT]** 发布档解包后按使用文档三步接入可运行——`dist/release-min-bot/` 档内探针 3/3（构造落位 / 消息驱动 confused / 暖机零闪白）；GitHub Release 资产 sha256 对照在 Release 发布后由 QA 复核

## 实施计划

### Phase 1: 发布管线适配

**任务**：
- [x] release.py GIF 档适配 + 自检项（三档重定义：full = GIF+页面+全部文档 / min = JS+gif 纯运行时 / bot = min+演示页+文档正文；FORBIDDEN 换轨 sheets 不进包；自检 GIF 逐主题 sha256 + Node 冒烟 v3 断言）
- [x] 版本号（build.mjs / manifest / README）三处一致核对（均 3.0.0）
- [x] pack_min.py v3 重写（GIF 直拷无转码、min 档轻量 README、bot 档 copy_docs；废弃 --bot-only/--quality）

### Phase 2: 演示页与闭环

**任务**：
- [x] 主仓 demo 页切换 + 浏览器实测（E2E 18/18）
- [x] README/使用文档/发布SOP/releases 归档 v3 全量换轨（badge、获取表格、API 速览、版本历史 v3.0.0 行）
- [x] GitHub Release v3.0.0 + issue #4 闭环（Phase 6 执行完毕：PR #5 merge `6340a15` → Release v3.0.0 Latest + 两 zip + sha256 → issue #4 评论闭环 CLOSED）
- [x] POC 临时产物清理 + POC README §八 收口（git rm 六项：arm-fallback / assets/gif / arm-c / manifest_v3_fragment.json / stable_frames.json / import_v3_assets.py；字节基线升级为 verify_assets.py `POC_BASELINE_SHA256` 指纹常量，门禁不降级）

**预期产出**：v3.0.0 发布档 zip + 线上演示页 + issue #4 closed

## 实施验证记录（2026-12-20）

| 验证项 | 结果 | 证据 |
|---|---|---|
| 预检（发布门禁） | verify.mjs **42/42** + verify_assets.py **8/8** ALL PASS | release.py `[1/5]` 阶段输出；指纹门禁 `POC_BASELINE_SHA256` 生效 |
| 发布全链 | `python3 tools/release.py --zip` 三档自检全过（边界干净 / 6 主题 / GIF 字节一致 / Node 冒烟） | full 79 文件 33.15 MB · min 9 文件 4.51 MB · bot 20 文件 4.67 MB + RELEASE.json + 三 zip |
| **[E2E]** 三入口 | headless Chromium 探针 **18/18** ALL PASS | 消息驱动 reactToMessage（→ confused，四键契约 from）· request 切主题 · 纯 img 直挂 · 暖机后原子切换零闪白 · 空首屏 src 不发请求 · v2 Planner 负向断言 |
| **[UAT]** 发布档接入 | bot 档档内探针 **3/3** ALL PASS | `dist/release-min-bot/` 解包即跑：使用文档三步接入 + 消息驱动 + 暖机零闪白 |
| POC 清理回归 | 清理后全链复跑全绿 | git rm 六项（11 文件）；保留基线（POC 两 README / arm-b1 / assets/sheets WebP）在库 |
| 版本号三处一致 | build.mjs `VERSION` / manifest `version` / README badge 均 **3.0.0** | 1-01 已验；README 换轨后复核 |
| 归档 | `releases/v3.0.0/`（min + bot 解包 + 两 zip，18 MB）+ releases/README v3 换轨 | v2.0.1 先例同构 |
| **[QA]** 独立对抗验收（一轮） | **PASS with notes**——门禁/E2E 22 断言/UAT 3/3/POC 清理/落档诚实度全部独立复现，无验证造假 | 发现 M1/M2（使用文档虚构 null 回退 + 触发示例假命中，已随归档 zip）+ m1–m9 文档失真 → [ISSUE-20261220-002](../issues/issue-20261220-002-qa-doc-contract-fictions.md) |
| **[QA]** 二轮修复回归 | 修复 commit `dac5507`：文档行为断言 36 条 Node 实测全 PASS + `release.py --zip` 全链复跑全过 + 归档重打（bot 档 docs 与 dist 逐文件一致、xiaodai.js 指纹 b88d925c 不变） | GitHub Release 发布前假契约已清除，Phase 6 出档无阻 |

**Phase 6 收口（2026-12-20 执行完毕）**：PR #5 merge（main `6340a15`）→ GitHub Release v3.0.0（Latest，min/bot 两 zip + sha256 资产，digest 与 `dist/RELEASE.json` 一致）→ issue #4 闭环评论后 CLOSED → issue-20261220-001 / issue-20261220-002 转 CLOSED → Epic AC 全勾收口。

## 依赖关系

- 依赖 Story：STORY-1-01（运行时正式化 + verify 全绿是发布前置）
- 被依赖 Story：无（Epic 收口 Story）

## 风险与缓解

| 风险 | 影响 | 概率 | 缓解措施 |
|---|---|---|---|
| release.py 预检含 16 帧素材断言（旧管线耦合） | 中 | 中 | 预检清单随 v3 档同步调整，自检改 GIF 字节校验 |
| Pages 部署演示页素材路径（相对路径依赖服务根） | 低 | 中 | 演示页 basePath 用主仓实际素材路径，E2E 实测覆盖 |

## 参考资料

- [设计文档 §4.7 使用方式](../../design/system_architecture_v3.0.md) · [§5 素材方案](../../design/system_architecture_v3.0.md)
- [发布 SOP](../../发布SOP.md) · POC arm-fallback 演示页（已随 POC 清理退役，git 历史可溯；同框架演示见主仓 `index.html` / `preview-reaction-bot.html`）
- [Epic-1](../prd/epic-1-v030-gif-delivery.md) · [STORY-1-01](./story-1-01-assets-runtime-formalize.md)

---

**创建日期**: 2026-12-20
**维护者**: linview
**相关 Epic**: EPIC-1
