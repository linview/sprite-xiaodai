---
id: "STORY-1-02"
epic_id: "EPIC-1"
title: "发布档与演示页（release 适配 + 主仓 demo 切换 + 版本历史）"
description: "tools/release.py 适配 GIF 档三档组装 + 主仓 index/preview 页切守成形态 + README 版本历史记 v0.3.0，issue #4 闭环"
status: "TODO"
priority: "P1"
story_points: 2
assignee: "linview"
start_date: "2026-12-21"
target_date: "2026-12-22"
completed_date: ""
verified_by: ""
verification_date: ""
verification_evidence: []
dependencies:
  - "STORY-1-01"
tags: ["v0.3.0", "release", "demo"]
version: "1.0"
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

- [ ] `python3 tools/release.py --zip` 预检/组装/自检全过，产出三档 + RELEASE.json
- [ ] 主仓两演示页守成形态可用（消息驱动 + 主题按钮 + 事件 log）
- [ ] README 版本历史含 v0.3.0 行；使用文档接入示例 = design §4.7
- [ ] GitHub Release v3.0.0 发布，issue #4 评论闭环
- [ ] POC 临时产物清理完成（保留基线仍在库，POC README §八 处置约定同步收口）

### 测试标准（按实现阶段）

- [ ] **[E2E]** 浏览器实测三入口：消息驱动（reactToMessage）/ 主题按钮（request）/ 无 JS 直挂（纯 img）全可用、切换零闪白（暖机后）
- [ ] **[UAT]** 发布档下载解包后按使用文档三步接入可运行（sha256 与 dist 一致）

## 实施计划

### Phase 1: 发布管线适配

**任务**：
- [ ] release.py GIF 档适配 + 自检项
- [ ] 版本号（build.mjs / manifest / README）三处一致核对

### Phase 2: 演示页与闭环

**任务**：
- [ ] 主仓 demo 页切换 + 浏览器实测
- [ ] README/使用文档/Release/issue #4 闭环
- [ ] POC 临时产物清理 + POC README §八 收口

**预期产出**：v3.0.0 发布档 zip + 线上演示页 + issue #4 closed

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
- [发布 SOP](../../发布SOP.md) · [POC arm-fallback 演示页](../../analysis/poc_32frame_adoption/demo/arm-fallback/index.html)
- [Epic-1](../prd/epic-1-v030-gif-delivery.md) · [STORY-1-01](./story-1-01-assets-runtime-formalize.md)

---

**创建日期**: 2026-12-20
**维护者**: linview
**相关 Epic**: EPIC-1
