# 冗余审计清单 · 2026-12-20

> 口径：对工程仓 `xiaodai-sprite-release`（交付版本 2.0.1）做全量盘点，按「可清理性」分级。
> **本报告只列不删**——所有删除动作待逐项确认后执行。
> 前提约束：发布 SOP 一句话原则「工程仓保持完整，瘦身只发生在发布产物里」；`dist/` 是纯输出可随时重建。

## 0. 总览

| 类别 | 内容 | 体量 | 一句话结论 |
|---|---|---|---|
| **A 可清理** | `dist/` 流水线产物 | ~84.5 MB | 随时 `rm -rf dist` 重建，零风险 |
| **B 进行中** | v3.0.0 新素材 zip ×2 | 50 MB | **不可动**（另一 session 专项调研中） |
| **C 需决策** | `releases/v2.0.0/` 定版归档 | 8.5 MB | 被取代，删除收益小，倾向保留 |
| **D 不可清理** | 素材链路输入 / 报告 / 旧版脚本 | ~44 MB | 看似冗余实为依赖，逐条证据见 §4 |
| **E 代码级** | 死输出与幽灵引用 | ~60 KB | 改代码，不改文件（patch 建议） |

## 1. A 类：立即可清理（无风险）

`dist/` 内的流水线产物（发布输出，`git status` 不跟踪，`.gitignore` 已覆盖）：

| 路径 | 体积 | 说明 |
|---|---|---|
| `dist/release-full/` | 38 MB | 标准档输出目录 |
| `dist/release-min/` | 2.7 MB | 轻量档输出目录 |
| `dist/release-min-bot/` | 1.7 MB | 极简档输出目录 |
| `dist/xiaodai-sprite-full.zip` | 38 MB | 标准档 zip |
| `dist/xiaodai-sprite-min.zip` | 2.5 MB | 轻量档 zip |
| `dist/xiaodai-sprite-min-bot.zip` | 1.6 MB | 极简档 zip |
| `dist/RELEASE.json` | 4 KB | 发布清单 |

重建方式（发布 SOP §6）：`rm -rf dist && python3 tools/release.py --zip`，含 sha256 逐字节可复现。

⚠️ **清理时的唯一保护项**：`dist/xiaodai-v3.0.0-v4-assets.zip` 不属于流水线产物，见 B 类——清理 A 类时**必须先把它移出 `dist/`**（发布前 `rm -rf dist` 是 SOP 标准动作，放在 dist 里迟早被误删）。

## 2. B 类：进行中工作（不可清理）

| 路径 | 体积 | 状态 |
|---|---|---|
| `raw/xiaodai-v3.0.0-v4-assets.zip` | 25 MB | 面向 v3.0.0 的新素材包，另一 session 专项调研设计中 |
| `dist/xiaodai-v3.0.0-v4-assets.zip` | 25 MB | 同一素材的第二份拷贝（同大小同时间戳），手工放进了 `dist/` |

- 两份均为未跟踪文件（`.gitignore` 的 `*.zip` 全局规则命中，仅 `releases/` 例外），不会误入版本库。
- 建议（仅建议，不动手）：`dist/` 那份移到调研工作目录或与 `raw/` 那份合并管理；是否需要双拷贝由负责 v3.0.0 的 session 决定。

## 3. C 类：需用户决策

| 路径 | 体积 | 现状 |
|---|---|---|
| `releases/v2.0.0/` | 8.5 MB | issue #2 修复前的定版归档（含 release-min / release-min-bot / 2 个 zip），已被 `releases/v2.0.1/` 取代，README 获取链接均已指向 v2.0.1 |

- 删除收益：8.5 MB（占仓库约 5%）。
- 保留理由：`releases/` 的既有约定是「已定版交付包随仓库留档」；v2.0.0 是 issue #1/#2 修复前的行为基线，回归对照偶有用。
- 倾向：**保留**。若决定删，`rm -rf releases/v2.0.0` 即可，无任何引用断链（已核实全仓无指向 v2.0.0 的活链接）。

## 4. D 类：不可清理清单（防误删护栏）

以下资产「看起来像中间产物 / 旧版本」，实际是活依赖：

| 资产 | 体积 | 为什么不能删 |
|---|---|---|
| `raw/*.png`（6 张网格原图） | 36 MB | 素材管线 ① 的唯一上游输入；重跑入口 |
| `interp-experiment/raw/`（49 张 halfway 图） | ~25 MB | 管线 ③（v4 稳定化）的唯一上游输入；重跑入口 |
| `interp-experiment/build16.py` / `build16_stable.py` / `build16_stable_v3.py` | <100 KB | **不是旧版死代码**：v4 脚本的 import 依赖链（v4→v3→stable→build16→build.py），删任何一个 ③ 直接崩 |
| `interp-experiment/*_16_stable_v4_report.json`（6 份） | <100 KB | `manifest.json` `stabilization.report` 逐条引用；`tests/verify_assets.py` §6 读取指标做门禁 |
| `frames/` `frames_alpha/` `frames16/` `frames16_alpha/` | ~33 MB | `manifest.json` `frames[].png/.alpha` 逐帧引用；`tests/verify_assets.py` §2 以单帧为基准做 sheet 逐像素比对 |
| `gif/`（预览 GIF） | 20 MB | `manifest.json` `gif/loop_gif` 字段引用；README 徽章图直接展示 |
| `sheets/`（24 张） | 32 MB | 运行时素材本体 |
| `releases/v2.0.1/` | 8.5 MB | 当前定版，README「获取」链接指向 |
| `src/demo/*`、`tools/*`、三份 docs | — | 构建链路与文档 |

管线中间产物现状：③④ 的 v4 sheet / GIF / check 图**已不在仓内**（历史上已清理），当前保留的只有上游输入与报告——重跑从 ③ 开始即可完整重建（管线确定性已实测，403 个资产逐字节一致）。`interp-experiment/gif/` 目录当前不存在，④ 的 `make_gif16.py` 会 `os.makedirs(exist_ok=True)` 自建，无需手工补。

## 5. E 类：代码级冗余（patch 建议，改代码不改文件）

| # | 位置 | 问题 | 建议 |
|---|---|---|---|
| 1 | `enhance.py`、`promote16.py` | 仍写 `manifest.js`（v2.0 起无任何消费方，约 30 KB 死输出，开发文档已注明可删） | 删掉两处写盘逻辑 |
| 2 | `build.py` | 每次跑 ① 生成 `contact_sheet.png` 便捷拼图（当前已不在仓内，重跑会再出现） | 移除该输出或加开关 |
| 3 | `manifest.json` `usage.compare` | 幽灵引用 `preview-16.html`——文件不存在，v1.1 遗留 | 清理该字段 → 重建 bundle；注意升 patch 版本并同步 `tools/build.mjs` 的 `VERSION` |

三项都属于「文案/工具」级 patch（版本策略 patch 档），互不阻塞，可一次 patch 带走。**当前均无运行时危害**（无消费方 / 无门禁检查该字段），不修也不影响正确性。

## 6. 建议的执行顺序

1. （现在可做）`dist/` 流水线产物清理——先把 `dist/xiaodai-v3.0.0-v4-assets.zip` 移出，再删 A 类七项；
2. （v3.0.0 调研结束后）决定两个素材 zip 的去留；
3. （可选）决定 `releases/v2.0.0/` 去留；
4. （下次 patch 版本）E 类三项代码清理。

## 7. 执行记录（2026-12-20 用户决策后）

| 项 | 决策与执行 |
|---|---|
| A 类 `dist/` | **不清理、不提交**——`.gitignore` 已声明 `dist/`，本地与远端（origin/main）均无跟踪文件，无需动作；`dist/` 内 v3.0.0 zip 原地保留 |
| B 类 v3.0.0 zip ×2 | 进行中工作，未动 |
| C 类 `releases/v2.0.0/` | **已删除**（`git rm -r`，本地与远端随下次 push 同步；`releases/README.md` 已留删除记录与 git 历史考证指引） |
| E 类代码冗余 | **已清理**（patch 版本 2.0.1 → 2.0.2）：① `enhance.py` / `promote16.py` 不再写 `manifest.js`；② `build.py` 移除 `contact_sheet.png` 拼图死代码（含 `ImageDraw` / `ImageFont` 死 import）；③ `manifest.json` 删除 `usage.compare` 幽灵引用，另清 `src/` 注释与报错文案里 v1 的 `manifest.js` 引入说明；bundle 重建后双校验全绿 |

---

*盘点方法：`du` 逐目录体积 + `grep -rn` 全仓引用扫描（排除 `releases/` 冻结快照与 `dist/` 产物）+ manifest 字段引用核对。配套架构文档见 [docs/design/system_architecture_v1.0.md](../docs/design/system_architecture_v1.0.md)，测试资产索引见 [tests/README.md](../tests/README.md)。*
