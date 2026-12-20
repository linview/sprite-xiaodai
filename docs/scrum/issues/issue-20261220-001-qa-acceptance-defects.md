---
id: "ISSUE-20261220-001"
title: "QA 验收 STORY-1-01 三项发现：词表裸收「急」误报 + reactToMessage 缺 from 契约键 + tests/README 断言面脱节"
severity: "P1"
status: "CLOSED"
created: "2026-12-20"
confirmed_date: "2026-12-20"
fixing_date: "2026-12-20"
fixed_date: "2026-12-20"
closed_date: "2026-12-20"
closed_by: "f329e1b"
related_story: "STORY-1-01"
reported_by: "QA 对抗验收（独立 Agent）"
---

# ISSUE-20261220-001: QA 验收三项发现

## 背景

STORY-1-01（commit `a54fad6`）独立对抗验收结论 **PASS with notes**：8/8 AC 属实可转 COMPLETED，附 3 项需跟踪发现（探针脚本 `/tmp/qa_probe_story101.cjs`，37 词表探针 + 30 协议断言，仓库零改动）。

## 缺陷清单

### D1（Major，P1）：overwhelmed 词表裸收歧义单字「急」

- **复现**（QA 探针实测）：
  - `不急，慢慢来` → overwhelmed / matched=「急」/ score 6 ❌（安抚句落崩溃中）
  - `别急，文件马上处理好` → overwhelmed / matched=「急」/ score 6 ❌（急(6) 压过 文件/处理(5)）
- **根因**：POC 冻结词表 80 词条中唯一内容型裸单字，原样移植进 `src/xiaodai-reaction-bot.js:43`。design §3.2 歧义单字铁律只豁免了 咋/啥/唉，「急」未入册——POC 遗留缺陷随移植进入正式交付。
- **修复**：删正则中的裸 `急|`，保留 `紧急` 并补 `急死|急疯` 词组（覆盖「急死了」口语场景；QA 建议「保留紧急/急死了类词组」方向；「着急」因撞「不着急」子串刻意不收）。`不急/别急` 类句子回落 waiting 兜底，漏报到中性主题远好于误报到崩溃。
- **回归**：verify.mjs §4 守界反例补 2 条（`不急，慢慢来`→waiting；`别急，文件马上处理好`→working）；design §3.2 高危单字清单同步补「急」。

### D2（Minor，P2）：reactToMessage 返回缺 §4.3 承诺的 `from` 键

- **复现**：`bot.reactToMessage('这是什么意思？')` 返回 `{emotion, matched, score}` 三键；design §4.3 承诺四键含 `from`（切换前主题）。`reaction` 事件载荷有 from，仅返回值缺失。
- **根因**：POC 蓝本同样缺（设计表与蓝本自相矛盾），移植忠实但契约缺口。
- **修复**：实现补 `from`（一行）；verify.mjs §8 断言按 §4.3 契约改写为四键（原断言判据收窄掩盖了此缺口，QA 断言独立性审查点名的唯一实质风险项）。

### D3（Minor，P3）：tests/README.md 断言面描述脱节

- 仍描述旧 29 项 / 46 短语 / 帧位模型（isKeyFrame/keyOfFrame/beatOfFrame）/ playPhrase / issue #1#2 回归专项——与现行 41 项守成断言面（词表 45 场景 + 守界反例 + Preloader 协议 + 排队后写覆盖 + destroy/error 路径）全面脱节，两 Story 均未认领。
- **修复**：按 41 项现状改写测试分层映射表。

## 不修复记档项（QA Note，非缺陷）

- **Minor-2**：英文子串误报（`what⊂whatever`、`how⊂show` 落 confused）——设计未承诺英文分词，词表下轮修订加词边界，记档不动。
- **Note-3**：同主题 request 同步 emit emotion（POC 同款），设计未规定事件顺序，备查。
- **Note-4**：matched 取首个命中而非最长命中（§3.3 既定语义），备查。
- **Note-1**：STORY-1-01 文档引用的 POC 基线路径笔误（`demo/arm-fallback/assets/gif/` → 实际 `demo/assets/gif/`），随本修复的 story 落档一并勘误。

## 处置计划

在 STORY-1-02 发版前于本 PR 内修复 D1/D2/D3（closed_by 指向修复 commit），PR merge 后置 CLOSED。

---
**维护者**: linview
