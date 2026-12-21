# Changelog

本项目所有显著变更记录于此文件。格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [SemVer](https://semver.org/lang/zh-CN/)。定版交付物下载见
[GitHub Releases](https://github.com/linview/sprite-xiaodai/releases)。

## [Unreleased]

### Changed（2026-12-21 仓库精简——工程整理，未定版）

- **releases/ 目录归档废止**：定版交付包不再随仓库提交（`.gitignore` 已覆盖 `releases/`），
  版本化发布统一走 GitHub Release 附件；本文件成为版本叙事唯一入口（README 版本历史表已指向此处）。
- **v2 帧驱动素材与管线移除**：`raw/`、`sheets/`、`frames/`、`frames_alpha/`、`frames16/`、
  `frames16_alpha/`、`interp-experiment/`、`gif/` 中 30 个 v2 遗留文件（v1 原始 gif / 16 帧稳定 gif /
  loop gif / 两个 webp 系列）、根部 `build.py` / `enhance.py` / `promote16.py` 与
  `tools/fix_alpha.py` / `tools/make_gif16.py`——v3 全链路（构建/校验/发布/部署/运行时）对它们零引用。
  v2 定版交付物见 GitHub Release v2.0.0 / v2.0.1 附件。
- **git 历史重写**（filter-repo）：上述路径自全部历史抹除，clone 体积从 ~204 MB 降至 ~20 MB 级；
  旧 commit SHA 全部失效（过程文档中的 SHA 引用以叙事为准）。
- `docs/images/` 10 张 v2 过程截图 PNG 移除（5 张被文档引用的 SVG 保留）；
  full 档随 `gif/` 投影收敛为 6 张守成 GIF，体积显著下降（分档体积以 `dist/RELEASE.json` 为准）。
- `manifest.json` `archive_note`、`tests/`、`docs/`（发布SOP / 开发文档 / design v3.0）中的
  素材留档声明同步改写为精简后表述。

### Added

- 本文件（CHANGELOG.md）：v1.0 → v3.0.0 全史版本叙事。

### 说明

- 定版 Release v3.0.0 附件 zip 与精简后工作区产物存在 `archive_note` 文案差异（定版不追改；
  下次定版时统一）。`raw/xiaodai-v3.0.0-v4-assets.zip`（素材调研源包，gitignored）不属 git 管辖，未随精简移动。

## [3.0.0] - 2026-12-20

[Release](https://github.com/linview/sprite-xiaodai/releases/tag/v3.0.0) · EPIC-1 交付（PR #5/#6）。

### Changed

- **素材形态换代（major）**：v2 帧驱动（16 帧 WebP sheet + Planner 抽帧）→ **守成 GIF 直挂**——
  每主题一张 32 帧 GIF（`{theme}_32.gif`，320×364，5 秒精确循环），`<img>` 原生自播，零依赖单文件包。
- **帧驱动 API 退役**：Planner / playPhrase / cadence / liveliness / seed 不在 v3 运行时中。
- 响应层工程化：Preloader 预载零闪白（缓存未命中不设 src）、排队后写覆盖语义（issue #2 回归延续）、
  事件协议（`reaction` 五键 / `emotion` / `error`）、可插拔识别器（`options.classifier`）。
- 发布三档重定义：min（纯运行时）/ min-bot（+演示页+文档）/ full（工程仓 gif/+docs 投影）。

### Fixed

- 情绪辨识度目标闭环（issue #4）：内置中英文词表 45 场景实测全命中 + 高危单字守界反例
  （「不急，慢慢来」不误报）；QA 两轮对抗验收发现的文档契约缺陷全数修复（issue #4 评论）。

## [2.0.2] - 2026-12-20

未定版 patch（仅工程仓，无 GitHub Release / tag）：冗余审计 E 类清理——移除管线死输出
（`manifest.js` 双写 / `contact_sheet.png`）、`manifest.json` `usage.compare` 幽灵引用；
校验脚本集中到 `tests/`。v2 素材校验器（16 帧 sheet 门禁）随 v3 守成档退役。

## [2.0.1] - 2026-12-19

[Release](https://github.com/linview/sprite-xiaodai/releases/tag/v2.0.1)。

### Fixed

- `request()` / `reactToMessage()` 情绪切换静默失效（issue #2）：排队不再提前改写 baseId、
  窗口期感知 pending；`playPhrase()` 反馈联动窗口期误抛修复。v2.0.0 归档资产重建为修复版。

## [2.0.0] - 2026-12-15

[Release](https://github.com/linview/sprite-xiaodai/releases/tag/v2.0.0)（⚠️ 本版存在已知缺陷
issue #1/#2，页面资产已于 2026-12-18 重建为修复版，正式修复见 v2.0.1）。

### Added

- 初始导入：单文件 `xiaodai.js`、单页 SPA 演示、16 帧稳定化素材（v4）、Planner 帧驱动 API、
  双回归校验、三类文档（使用/开发/发布SOP）、GitHub Pages 自动部署。

## [1.3] / [1.2] / [1.1] / [1.0]

v1.x 发生于 git 初始导入前（无 git 时间戳），随 v2.0.0 初始导入定案：

- **v1.3**：情绪顿挫感——`CADENCE` 语义标注、`setCadence()`、短语 41→46。
- **v1.2**：`XiaodaiReactionBot`——随机短语编排、安全边界切换、情绪识别。
- **v1.1**：16 帧稳定版（v4）纳入主包。
- **v1.0**：6 主题 × 8 帧原版 + `XiaodaiAgent`。
