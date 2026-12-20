# tests/ —— 测试资产集中管理

本目录集中管理 magic-xiaodai 包的全部**可执行回归校验**。`verify.mjs` 任一失败即 `exit 1`，已挂在 GitHub Actions（`.github/workflows/deploy-pages.yml`）与发布流水线（`tools/release.py` 预检阶段）作为门禁。

## 快速运行

```bash
node tests/verify.mjs           # 运行时逻辑校验（41 项，Node ≥ 16，无第三方依赖）
python3 tests/verify_assets.py  # 素材像素级校验（9 项，需 Pillow / numpy / scipy；校验对象为 v2 留档 PNG sheet）
```

两个脚本的根目录定位都基于「脚本自身位置向上两级」，从任意 cwd 调用均可。

## 测试分层映射（UT → API → SIT → E2E → UAT）

本项目是零依赖前端动画包：无 HTTP API、无数据库，经典五层金字塔按下表映射到本包的实际资产。「层」回答测多深（集成深度），映射保持金字塔底层多、顶层少的形态。v3.0.0 守成 GIF 档后，帧驱动断言（16 帧位模型 / 46 短语 / CADENCE / RNG / bot 帧实跑）已整体移除，断言面换轨为**词表识别 + 预载协议 + 排队语义**：

| 层级 | 本包对应资产 | 判对错的标准（oracle） | 规模 |
|---|---|---|---|
| **UT**（单元） | `verify.mjs` §1-§7：bundle 导出（版本四处一致 / UMD 双模式 / Planner 负向断言）、manifest 结构与素材路径存在性、词表 45 场景全命中、守界反例 8 条（高危单字 错/累/烦/难/忙/困/急 不误抢）、可插拔识别器（options.classifier / persona.classifier / 非法主题兜底）、Preloader 预载协议（约定寻址 / 回调排队 / 缓存同步回调 / warmup）、Bot 构造副作用与方法链（320×364 / v2 options 宽容吸收 / on-off / 同主题直发） | 纯函数精确值（识别位次与评分、路径约定、状态键集） | 最多（约 33 项） |
| **API**（接口契约） | `verify.mjs` §8：`reactToMessage` 返回四键契约 `{emotion, matched, score, from}`（§4.3）、`reaction` 事件载荷字段（text/emotion/matched/score/from） | 公开接口的返回值与事件载荷 | 并入 UT 项 |
| **SIT**（组件集成） | `verify.mjs` §8：排队后写覆盖语义（同 tick 双写 pending 只留最后 / 被覆盖目标预载完成不落地 / 最新目标落地且状态一致）——issue #2 回归语义在 v3 的延续 | 状态机不变量（单槽位 pending 后写覆盖） | 适中 |
| **回归专项** | `verify.mjs` §4：ISSUE-20261220-001 D1（词表裸「急」误报：「不急，慢慢来」必须落 waiting、「急死了」词组化后仍可达 overwhelmed） | 已修复缺陷的复现场景必须通过 | 并入 UT 项 |
| **素材门禁** | `verify_assets.py`：校验 v2 留档 PNG sheet（尺寸 / sheet 与单帧逐像素一致 / alpha 边缘洁净 / v4 稳定化指标）。v3 运行时主素材是 `gif/{theme}_32.gif`，其字节基线由 POC 留档 `docs/analysis/poc_32frame_adoption/demo/assets/gif/` 承担（`verify.mjs` §2 校验在库存在性） | 像素级精确比对 + 字节级 sha256 | 9 项 |
| **E2E**（端到端） | 浏览器实测三入口（消息驱动 reactToMessage / 主题按钮 request / 暖机后切换零闪白）——STORY-1-02 验收范围；CI 组装发布 GitHub Pages（校验失败不部署） | 用户可见页面行为 | 较少 |
| **UAT**（验收） | 在线演示 https://linview.github.io/sprite-xiaodai/ （首页 `#/` + `#/bot`）人工体验 | 用户感知的动画质量 | 最少 |

专项测试选型备注（oracle 分类学）：素材字节基线对照（GIF sha256 逐文件一致）属 **PBT 形态**（强 oracle 不变量）；词表守界反例为**语义边界样本**（判据来自 design §3.2 而非实现输出回灌）；本项目无崩溃发现诉求，不做 Monkey/Fuzz。

## 测试证据索引（留在原位、不迁入 tests/）

以下资产是校验的**输入或证据**，被 manifest / 脚本按相对路径引用，移动会断链，故原地留档：

| 证据 | 位置 | 被谁消费 |
|---|---|---|
| v4 稳定化报告（6 份 JSON） | `interp-experiment/*_16_stable_v4_report.json` | `manifest.json` `stabilization` 引用；`verify_assets.py` §6 读取指标 |
| 插值上游原图（49 张 halfway） | `interp-experiment/raw/` | v2 素材管线 ③ 的输入（重跑入口） |
| 主题网格原图 | `raw/` | v2 素材管线 ① 的输入（重跑入口） |
| v3 GIF 字节基线 | `docs/analysis/poc_32frame_adoption/demo/assets/gif/`（POC 留档） | `gif/{theme}_32.gif` 落包 sha256 对照（STORY-1-01 已逐文件验证一致） |
| WebP 终裁留档 | `docs/analysis/poc_32frame_adoption/assets/sheets/` | `manifest.json` `webp_archive` 引用（`verify.mjs` §2 校验在库） |
| 定版交付归档 | `releases/` | 发布基线对照（README 获取链接指向） |
