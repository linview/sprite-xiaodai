# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

magic-xiaodai 情绪 Sprite + Reaction Bot：同一角色、10 主题（6 情绪 waiting / working / answering / confused / apologizing / overwhelmed + 4 idle 待机 idle / idle-sleepy / idle-curious / idle-blank，v3.1.0 增补），**v3.1.0 守成 GIF 档**——每主题一张 GIF 直接挂载自播：9 主题 32 帧 / 5 秒精确循环，idle-blank 例外 16 帧 / 2s（寻址 `gif/{theme}_{frame_count}.gif`，320×364），封装成零依赖、单文件前端 JS 包（`xiaodai.js` + `gif/`）。v2 帧驱动 API（Planner / playPhrase / cadence / liveliness / seed）已退役，v3 不存在。

详细文档按场景查阅：
- 接进产品 → `docs/使用文档.md`（三行接入 / API / 词表 / React·Vue 示例）
- 继续迭代这个包 → `docs/开发文档.md`（头部有版本定位与精简注记）+ `docs/design/system_architecture_v3.0.md`（现行权威，含 §4 对外接口协议与 §10 v3.1 idle 增补节）
- 出发布包 → `docs/发布SOP.md`

## 常用命令

```bash
# 程序与页面构建（Node ≥ 16，无第三方依赖）
node tools/build.mjs            # src/ + manifest.json → xiaodai.js + index.html + preview-reaction-bot.html

# 校验（任一失败即 exit 1，可直接挂 CI）
node tests/verify.mjs           # 运行时逻辑校验（45 项：词表 57 场景 + 守界反例 10 条 + idle 位次/帧档寻址 + Preloader/排队/事件协议 + destroy/error）
python3 tests/verify_assets.py  # 素材门禁（8 项：尺寸/帧数/逐帧时长/透明索引 + sha256 冻结指纹 10 条；帧数档按主题声明参数化，需 Pillow；pyenv 3.11.13）

# 发布流水线：预检(45+8) → 构建 → 组装三档 → 自检 → dist/RELEASE.json + 三 zip
python3 tools/release.py --zip
```

素材校验与发布用 pyenv 3.11.13：`export PATH="/Users/linview/.pyenv/versions/3.11.13/bin:$PATH"`。

## 架构

### 构建链路（Node）

`tools/build.mjs` 把 `manifest.json`（内联为 `XIAODAI_MANIFEST`，GIF 档按约定寻址 `{basePath}{theme}_{frame_count}.gif`，不依赖清单驱动播放）+ `src/xiaodai-agent.js` + `src/xiaodai-reaction-bot.js` 组装成单文件 `xiaodai.js`（UMD：浏览器挂全局 `XiaodaiReactionBot` / `XiaodaiAgent` / `Xiaodai`，Node 走 CommonJS）；`src/demo/*` 生成两个演示页。

### 运行时（`xiaodai.js` 内，v3 守成档）

- **`XiaodaiAgent`**（播放器）：GIF 直挂 + 预载缓存 + **原子切换**——预载缓存未命中时不设 `img.src`（空 src 不发请求），预载完成后原子落位，首屏与切换零闪白。
- **`XiaodaiReactionBot`**（编排器）：内部驱动 Agent；`reactToMessage` → `classifyMessage`（内置中英文规则词表，57 场景实测全命中，可 `classifier` 选项整体替换）→ `request({ emotion })` 排队后写覆盖；事件协议 `reaction`（识别结果五键）/ `emotion`（切换落地）/ `error`；`reactToMessage` 返回 `{ emotion, matched, score, from }`。
- 评分 = 匹配词长 + 位次权重（apologizing > overwhelmed > confused > working > answering > idle-sleepy > idle-curious > idle-blank > idle > waiting；idle 系 v3.1.0 插入，waiting 兜底语义不变）。

### 发布三档（`tools/release.py` / `tools/pack_min.py`）

- `release-min`（7.3 MB zip）：`xiaodai.js` + `gif/`（10 张）+ 裁剪清单 + 轻量 README；`release-min-bot`（7.4 MB zip）：min + 演示页 + 文档正文（copy_docs 配图按档内判定替换未打包图）；`release-full`（9.8 MB zip）：工程仓 gif/ + docs/ 整目录投影，清单不裁剪。
- min/bot 档裁掉 `webp_archive` 引用（防清单悬空）并用裁剪清单重建 `xiaodai.js`——**min/bot 档 xiaodai.js 一致，full 档不同**，指纹核对看 `dist/RELEASE.json` 分档记录。
- 交付档 manifest 不允许引用未打包文件（自检第 ④ 步逐条核对）。

## 三条不可违反的不变量（v3）

1. **素材字节冻结**：10 主题 GIF 的 sha256 以 `tests/verify_assets.py` 的 `POC_BASELINE_SHA256` 指纹常量为门禁（6 存量 POC 期冻结 + 4 idle v3.1.0 冻结），改素材必须先过全链验证并更新指纹。
2. **高危单字守界**：错/累/烦/难/忙/困/急 等歧义单字不裸收词表，必须双字以上词组收词——防「不急，慢慢来」「别急」误报 overwhelmed（`tests/verify.mjs` §4 有守界反例断言）。
3. **文档契约 = 源码实测**：门面文档（使用文档/README）的每个 API 断言、示例、事件载荷必须逐字对照 `src/` 实测——两轮 QA 验收抓出的缺陷全部是「文档臆造契约」（null 回退虚构、示例不在词表、matched 声明不实）。

## 改动后的最小回归

| 改了什么 | 要跑什么 |
|---|---|
| `src/**` 或 `manifest.json` | `node tools/build.mjs && node tests/verify.mjs` |
| 素材 / 词表 / 识别 | 再加 `python3 tests/verify_assets.py`；出包前 `python3 tools/release.py --zip` 全链 |
| 文档（对外契约类） | 对照源码实测断言（Node `require('./dist/release-min/xiaodai.js')` 冒烟）+ 版本叙事变更同步 `CHANGELOG.md` |

## 关键坑

- 初始挂载 `img` 无 `src` 是**设计行为**（预载完成才落位，零闪白），不是 bug；E2E 断言要轮询等落位，不能同步查。
- 业务高频切情绪用 `request({ emotion })` / `reactToMessage()`（排队后写覆盖）；`setEmotion()` 是 `request` 的别名（GIF 档无帧语义，同样等预载原子切换）。
- 版本号：`tools/build.mjs` 的 `VERSION`（当前 `3.1.0`）打进 `xiaodai.js` 头部；`manifest.json` `version` 与 README badge 保持一致。版本策略（发布SOP §7）：patch = 文档/工具；minor = 新主题/词表扩充；major = 素材形态或接口协议变化。**定版流程**：release.py 出包 → GitHub Release（先建本体再逐资产 upload）→ CHANGELOG.md `[Unreleased]` 收口定版段 → badge/VERSION 同步（2026-12-21 起 releases/ 目录归档已废止）。
- 远端 origin 是 HTTPS URL，push 大二进制（GIF/zip）偶发挂起超时——卡住时改走 SSH 显式 URL 即恢复：`git push --force-with-lease=<branch>:<已知远端SHA> git@github.com:linview/sprite-xiaodai.git <branch>:<branch>`（租约用刚 `ls-remote` 观测到的值，防覆盖他人推送）。
- v2 帧驱动素材与管线（raw/sheets/frames*/interp-experiment + `build.py`/`enhance.py`/`promote16.py`/`fix_alpha.py`/`make_gif16.py`）已于 2026-12-21 **彻底移除**：工作区出库（PR #7）+ filter-repo 历史重写（同日执行）——工作区与 git 历史均不存在（`.git` 207M → 10M），旧 commit SHA 全部失效。v2 定版交付物只存 GitHub Release v2.0.0/v2.0.1 附件；行为层重启研究的方法论见 `docs/开发文档.md`（横幅有精简注记）。**重写前全历史仅存备份 bundle**：`/Users/linview/Workspace/proj/github/linview/xiaodai-backup-pre-filter.bundle`（170M，含重写前全部 commit 与 tag，`git clone <bundle>` 可找回 v2 历史）——验收前勿删。
- `.github/workflows/deploy-pages.yml` 与 `tools/pack_min.py` 参数保持同步（曾因 v2 残留 `--quality` 参数差点挂 CI）。

## 版本坐标

- 现行版本：交付包 3.1.0 = 素材包 v3.0.0-v5（4 idle 主题增补，EPIC-2 / PR #8）；GitHub Release `v3.1.0`（Latest，min/bot 两 zip + sha256）。上一版 v3.0.0 = 素材包 v3.0.0-v4（EPIC-1）。
- 版本化发布 = GitHub Release 附件 + 根 `CHANGELOG.md`（Keep a Changelog；2026-12-21 起 releases/ 目录归档废止）；`dist/` 是 gitignored 构建输出。git 历史已于 2026-12-21 重写（filter-repo 抹除 v2 素材路径，`.git` 207M → 10M），重写前的旧 commit SHA 引用一律失效（过程文档中的旧 SHA 以叙事为准）。
