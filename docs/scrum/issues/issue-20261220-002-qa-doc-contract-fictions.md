---
id: "ISSUE-20261220-002"
title: "QA 验收 STORY-1-02 文档契约缺陷：classifier null 回退虚构 + 触发示例假命中 + 事件/体积/管线描述失真"
severity: "P1"
status: "CLOSED"
created: "2026-12-20"
confirmed_date: "2026-12-20"
fixing_date: "2026-12-20"
fixed_date: "2026-12-20"
closed_date: "2026-12-20"
closed_by: "dac5507"
related_story: "STORY-1-02"
reported_by: "QA 对抗验收（独立 Agent，二轮）"
---

# ISSUE-20261220-002: QA 二轮验收文档契约缺陷

## 背景

STORY-1-02（commits `1773478` / `8b29bbb`）独立对抗验收结论 **PASS with notes**：门禁复跑（42/42 + 8/8 + release 三档全链）、E2E 22 断言、UAT 档内探针 3/3、POC 清理核对、story 落档诚实度**全部复现通过，未发现验证造假**；但本 story 亲手重写的《使用文档》存在 2 处 Major 行为性文档错误（已随 bot/full 归档包进入 zip，GitHub Release 发布前必须修掉并重新归档——本 issue 即该修复的落档）。

## 缺陷清单

### M1（Major，P1）：使用文档虚构「classifier 返回 null 落回内置词表」行为

- **复现**（QA node require 实测）：`classifyMessage('这是什么意思？', () => null)` → `{emotion:'waiting', score:1}`——**不回退**，任何文本直接判 waiting。
- **根因**：`src/xiaodai-reaction-bot.js:32` `customClassifier(...) || {}` 把 null 当空结果吞掉；design §4.5 只承诺「不配置则走默认词表」，从未承诺 null 回退——使用文档自创契约。照文档实现的接入方会**静默失去全部识别能力**。
- **修复**（`dac5507`）：§5.2 示例改为未命中显式 `return Xiaodai.classifyMessage(text)` + ⚠️ 行为注记（null/undefined 会被当空结果吞掉）。

### M2（Major，P1）：§5.1 触发示例表与词表脱节（6 例中 4 例假触发）

- **复现**：`马上好`/`排队中`/`processing`/`on it`（working 行）、`请讲`（answering 行）实测全部不命中落 waiting（score 0）；`待会儿`/`等你`（waiting 行）碰巧落 waiting 但走无命中兜底而非显式待机词——v2 短语时代残留示例混入 v3 全量重写。45 场景门禁真实全绿但示例表不在覆盖内。
- **修复**（`dac5507`）：触发示例全部换词表真实命中词（working: 在处理/跑一下/修一下/fix/code；answering: 你好/请问/问一下；waiting: 稍等/等一下/先这样/下班），修复后 36 条断言 Node 实测全过（含旧假触发反证 7 条不命中）。

### Minor（m1–m9，P2/P3，同 commit 修复）

- **m1** emotion 事件 `matched` 恒为 `''`（`src:118/:131` 硬编码），文档声明「为命中词」不实 → 事件表如实 + 命中词指向 `reaction` 与返回值；§6.4 埋点示例同步改双事件。
- **m2** `reaction` 事件（五键 `{text, emotion, matched, score, from}`，design §4.4 契约、verify.mjs §8 断言、演示页 log 四处在）在两份门面文档缺失 → 使用文档 §4.3 事件表与 README 事件订阅行补入。
- **m3** score 值错误：忙死了 6→7（词长 2 + overwhelmed 位次 5）、什么意思 6→8（4 + confused 位次 4）；上游 design:270 同源笔误一并勘误。
- **m4** full 档体积「37 MB」三处文档互相矛盾（实测 34,759,654 B = 34.76 MB）→ 全线统一 SI 口径：min 4.7 / bot 4.9 / full 34.8 MB。
- **m5** 发布SOP 两句与实现相反：「标准档裁剪清单」→ 实为 min/bot 裁剪、full `keep_archive` 不裁剪；「三档 xiaodai.js 内容一致」→ 实为 min/bot 一致、full 因保留 webp_archive 引用不同（指纹核对以 RELEASE.json 分档为准）。
- **m6** 交付边界「gif/（6 张守成 GIF）」与 full 档实际整目录 36 文件（含 v2 留档旧素材）不符 → 如实分档描述。
- **m7** releases/README 虚构 bot 档「五份 md / WebP 留档说明」（实际 4 份 md）→ 如实。
- **m8** design §7 演示页表 arm-fallback/arm-c 两行清理注记扫漏 → 补退役注记（与 §4/§5.1/§5.2 三处注记同构）。
- **m9** arm-b1 保留基线的 `verify-b1.mjs:22` 硬读已删的 `stable_frames.json`，证据脚本不可复跑且收口记录未提及 → POC 两 README 补断链注记。

## 不修复记档项（QA Note，非缺陷）

- **n1** pm 规范张力：IN_REVIEW 前置「功能标准 AC 全勾」vs GitHub Release AC 如实留 Phase 6——流程性挂起非瞒报（AC 6/7=86%≥80% 达标）；建议 pm 规范补「merge 后置 AC」豁免约定，随 Epic 收口提级。
- **n2** release.py 控制台「MB」实为 MiB（size/1024/1024）与 RELEASE.json 真 MB 并存——纯标注口径；文档侧已统一 SI MB，控制台口径不动（不影响任何自检判据）。
- **n3** QA 探针 E2E 第 5 项 FAIL 为 timing 伪影（http.server 访问日志反证 GIF 请求已发出），实质 22/22。

## 处置与回归

修复 commit `dac5507`（11 文件 + 归档两 zip 重打）：修复后全链复跑 `release.py --zip` 全过（预检 42/42 + 素材 8/8 + 三档自检 + Node 冒烟）；文档行为断言 36 条 Node 实测全 PASS；`releases/v3.0.0` bot 档 docs 与 dist 逐文件 diff 一致、`xiaodai.js` 三方指纹 b88d925c 不变。

QA 二轮复核（2026-12-20）：**PASS with notes**——M1/M2 + m1–m9 修复如实无虚报（QA 40/40 断言独立复测、门禁独立复跑全绿、归档与 dist 逐文件核对）；复核新发现三项小修（pack_min 配图替换误伤随包 SVG + 发布SOP 组装归属笔误 + badge 体积）以 commit `387e95c` 修复并重归档（修法较 QA 建议更彻底：存在性按档内判定，同时堵住工程仓 PNG 引用泄漏与 `../gif/` 留档引用裂图）。PR #5 merge 后转 CLOSED。

---
**维护者**: linview
