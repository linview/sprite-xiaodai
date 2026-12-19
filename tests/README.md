# tests/ —— 测试资产集中管理

本目录集中管理 magic-xiaodai 包的全部**可执行回归校验**。两条校验任一失败即 `exit 1`，已挂在 GitHub Actions（`.github/workflows/deploy-pages.yml`）与发布流水线（`tools/release.py` 预检阶段）作为门禁。

## 快速运行

```bash
node tests/verify.mjs           # 运行时逻辑校验（29 项，Node ≥ 16，无第三方依赖）
python3 tests/verify_assets.py  # 素材像素级校验（9 项，需 Pillow / numpy / scipy）
```

两个脚本的根目录定位都基于「脚本自身位置向上两级」，从任意 cwd 调用均可。

## 测试分层映射（UT → API → SIT → E2E → UAT）

本项目是零依赖前端动画包：无 HTTP API、无数据库，经典五层金字塔按下表映射到本包的实际资产。「层」回答测多深（集成深度），映射保持金字塔底层多、顶层少的形态：

| 层级 | 本包对应资产 | 判对错的标准（oracle） | 规模 |
|---|---|---|---|
| **UT**（单元） | `verify.mjs` §1-§7：bundle 导出、manifest 结构与路径、帧位模型换算（`isKeyFrame` / `keyOfFrame` / `beatOfFrame`）、46 条短语 × 3 seed 帧序展开、200 次随机拼接、顿挫倍率区间、识别样例、RNG 可复现 | 纯函数精确值（关键帧编号、区间边界、哈希序列） | 最多（约 24 项） |
| **API**（接口契约） | `verify.mjs` §1 + §3：UMD 导出面（浏览器全局 / CommonJS）、`request()` / `reactToMessage()` / `playPhrase()` 契约 | 公开接口的返回值与事件载荷 | 并入 UT 项 |
| **SIT**（组件集成） | `verify.mjs` §8：bot 真实运行 2 秒，编排器 + 播放器 + 内联 manifest 协同，断言相邻帧索引差 ≤ 1（含 16↔1 环接） | 数学不变量（本项目的 PBT 形态：帧序不变量在集成运行中恒成立） | 适中 |
| **回归专项** | `verify.mjs` §9：issue #1（`request()` 后主题永不切换）、issue #2（同 tick `playPhrase()` 误抛未知短语） | 已修复缺陷的复现场景必须通过 | 2 项 |
| **素材门禁** | `verify_assets.py`：尺寸 / sheet 与单帧逐像素一致 / alpha 边缘洁净 / 透明区非黑 / GIF 帧数 / v4 稳定化指标（锚点 62/363、人脸缩放 ∈ [0.90,1.10]、光影增益偏差 < 0.15） | 像素级精确比对 + 稳定化纪律阈值 | 9 项 |
| **E2E**（端到端） | CI 组装轻量档 → 发布 GitHub Pages（校验失败不部署）；发布 SOP §4 五分钟人工验收（胶片条不裂图、深色背景无描边、`basePath` 无 404） | 用户可见页面行为 | 较少 |
| **UAT**（验收） | 在线演示 https://linview.github.io/sprite-xiaodai/ （首页 `#/` + `#/bot`）人工体验 | 用户感知的动画质量 | 最少 |

专项测试选型备注（oracle 分类学）：素材管线确定性重放（403 文件逐字节一致）属 **PBT 形态**（强 oracle 不变量）；本项目无崩溃发现诉求，不做 Monkey/Fuzz。

## 测试证据索引（留在原位、不迁入 tests/）

以下资产是校验的**输入或证据**，被 manifest / 脚本按相对路径引用，移动会断链，故原地留档：

| 证据 | 位置 | 被谁消费 |
|---|---|---|
| v4 稳定化报告（6 份 JSON） | `interp-experiment/*_16_stable_v4_report.json` | `manifest.json` `stabilization.report` 引用；`verify_assets.py` §6 读取指标 |
| 插值上游原图（49 张 halfway） | `interp-experiment/raw/` | 素材管线 ③ 的输入（重跑入口） |
| 主题网格原图 | `raw/` | 素材管线 ① 的输入（重跑入口） |
| 定版交付归档 | `releases/v2.0.1/` | 发布基线对照（README 获取链接指向） |

## 目录纪律

- 新增可执行校验脚本放本目录（`tests/`），命名 snake_case / 与现有风格一致。
- 本目录不存放测试**数据产物**（报告输出走 `test_reports/`，gitignored）；只存放可执行校验与其说明。
- 升级帧数或加短语时，同步改 `verify.mjs` 内写死的常量（`FRAME_COUNT`=16、短语数 46）。
