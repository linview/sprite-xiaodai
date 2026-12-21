# 发布 SOP · 从工程仓到瘦身交付包

> **一句话原则**：工程仓即 v3 守成档的精简面貌（守成 GIF、源码、校验脚本、现行文档），
> **产物瘦身由流水线分档投影**。`dist/` 是纯输出，随时可以删掉重新生成；工程仓是唯一事实来源。

> 适用版本 **v3.0.0**（守成 GIF 档）。v2 帧驱动时代的素材与管线已随 2026-12-21 仓库精简移除
> （含 git 历史重写）；v2 定版交付物见 GitHub Release v2.0.0 / v2.0.1 附件，版本叙事见根 `CHANGELOG.md`。

---

## 1. 为什么要分两层

早期我们直接在工程目录里"删掉用不到的东西"来瘦身，踩过两个坑：

1. **删掉的是管线产物**，一旦要重新出图或回归校验就得从备份里恢复；
2. **清单悬空引用**：交付包不带的文件，`manifest.json` 里仍留着引用——**页面裂图，而自检脚本全绿**。

所以改成：**工程仓不动，交付由一条流水线从工程仓"投影"出来**，并在流水线里加一道
「清单里出现的每个路径都必须在本档内存在」的自检，专门堵第 2 类问题。

v3 守成档下这个问题以新形态出现过一次：min/bot 档不带 POC 留档目录（`docs/analysis/`），
但清单主题里的 `webp_archive` 字段指向它——所以流水线在 min/bot 档**裁掉 `webp_archive` 引用**，
full 档随 `docs/` 带入故引用有效。

---

## 2. 交付边界

| 进交付包 | 不进交付包 | 原因 |
|---|---|---|
| `xiaodai.js` `manifest.json` | `src/` `tools/` | 源码与工具是研发资产 |
| `gif/`（6 张守成 GIF，三档同源直拷） | `dist/` `site/` | 发布产物本身，不递归打包 |
| `index.html` `preview-reaction-bot.html` | | |
| `README.md`；full 档含 `docs/` | | |

> 2026-12-21 精简注记：`sheets/` `frames*/` `raw/` `interp-experiment/` 与根部 v2 素材脚本
> 已随仓库精简移除（不再属于工程资产，历史亦经重写抹除）；full 档的 `gif/` 投影随之收敛为
> 6 张守成 GIF。

**硬性规则**：交付档的 `manifest.json`（以及内联进 `xiaodai.js` 的那份）
**不允许引用本档没有打包的文件**。流水线按档裁剪 `webp_archive` 等字段，
自检阶段逐条核对 + GIF 逐主题 sha256 对照仓库源。

---

## 3. 一键发布

```bash
python3 tools/release.py            # 预检 → 构建 → 组装三档 → 自检 → 写 dist/RELEASE.json
python3 tools/release.py --zip      # 同上，额外打出三个 zip
python3 tools/release.py --skip-verify   # 素材没动过、只想重出包时跳过预检
```

执行环境：素材校验需要 Pillow，用 pyenv 3.11.13（`export PATH="/Users/linview/.pyenv/versions/3.11.13/bin:$PATH"`）。

### 五个阶段

| 阶段 | 做什么 | 失败即终止 |
|---|---|---|
| ① 预检 | `node tests/verify.mjs`（运行时逻辑 42 项）+ `python3 tests/verify_assets.py`（素材门禁 8 项：尺寸/帧数/逐帧时长/透明索引/sha256 冻结指纹） | ✅ |
| ② 构建 | `node tools/build.mjs` 由 `src/` 重新生成 `xiaodai.js` 与两个演示页 | ✅ |
| ③ 组装 | 生成三档产物（见下表）；**min/bot 档由 `tools/pack_min.py` 组装（裁剪清单去 `webp_archive` 并用裁剪后的清单重新构建 `xiaodai.js`，GIF 原样直拷，无转码）**；full 档由 `release.py` 的 `assemble_full` 组装（清单不裁剪，`docs/analysis/` 随包，`webp_archive` 引用有效） | ✅ |
| ④ 自检 | 边界检查（工程资产不得出现）+ 清单路径全部存在 + GIF 逐主题字节一致 + Node 冒烟（require / 版本 / 主题数 / 词表识别 / Planner 负向断言） | 报告问题 |
| ⑤ 清单 | 写 `dist/RELEASE.json`（时间、档位、文件数、体积、主题列表、`xiaodai.js` 的 sha256） | — |

### 三档产物

| 档位 | 目录 | 体积 | 内容 | 适合 |
|---|---|---|---|---|
| 轻量交付 | `dist/release-min/` | **4.7 MB** | `xiaodai.js` + `gif/` + 裁剪清单 + 轻量 README | 纯运行时接入 |
| 演示交付 | `dist/release-min-bot/` | **4.9 MB** | min + 两个演示页 + 文档正文 | 开箱即看 Reaction Bot |
| 标准交付 | `dist/release-full/` | **7.5 MB** | GIF 素材 + 页面 + 全部文档（含 POC 留档 WebP 引用） | 首次接入、留全量文档 |

三档差异（务必告诉接入方）：

- min/bot 档清单已裁掉 `webp_archive`（留档引用不悬空）；full 档保留（`docs/analysis/` 随包）；
- min 档没有演示页与文档，接入直接看包内 README；bot 档补齐演示页与文档正文（过程截图 PNG 不随包，正文内换为说明文字）；
- **min/bot 档的 `xiaodai.js` 内容一致**（同一裁剪清单重建）；full 档保留 `webp_archive` 引用，与前两档不同——核对指纹以 `dist/RELEASE.json` 的分档记录为准；
- 素材 GIF 三档均与仓库源逐字节一致。

---

## 4. 发布前的人工验收（5 分钟）

脚本只能保证"结构对"，下面几项要人眼看：

1. 打开 `dist/release-min-bot/index.html` 与 `#/bot`：角色正常播放，6 主题切换零闪白。
2. 把舞台背景改成深色（`#1c2333`）看一眼：GIF 透明边缘无白噪。
3. 改 `basePath` 指向 CDN 或子路径，确认 GIF 能加载（控制台无 404）。
4. min 档用一个最小页面验一次：`new XiaodaiReactionBot(el, { basePath: 'gif/' })` 能跑、`emotion` 事件正常。
5. 无 JS 场景抽查：`<img src="gif/waiting_32.gif">` 直挂可循环播放。

---

## 5. 常见坑

| 现象 | 原因 | 处理 |
|---|---|---|
| 页面打开 GIF 不动 / 控制台 404 | `file://` 下素材加载受同源策略限制 | 用 `python3 -m http.server` 打开 |
| 初始挂载 `img` 没有 `src` | 设计行为：预载缓存未命中不设 `src`（零闪白） | 构造后 `preloader.warmup()` 首切零等待 |
| 清单引用了未打包文件 | 档位裁剪遗漏 | 自检第 ④ 步会拦住；新字段记得加进裁剪表 |
| 改了素材忘了重建 | `xiaodai.js` 内联的是构建时的清单 | 走 `tools/release.py`，不要手改 `xiaodai.js` |
| 交付包越做越大 | 有人往 `dist/` 里手放文件 | `dist/` 只能由流水线生成，发布前先 `rm -rf dist` |

---

## 6. 回滚与重生成

- `dist/` 完全是输出：`rm -rf dist && python3 tools/release.py` 即可从工程仓重新生成。
- 工程仓已于 2026-12-21 完成精简（v2 素材移除 + 历史重写）；现役面貌下要再调产物边界，改流水线里的 `FULL_INCLUDE` / 档位定义，不要手删工程文件。
- 每次发布都会写 `dist/RELEASE.json`，含 `xiaodai.js` 与素材的指纹，可用于核对线上版本。

---

## 7. 版本号与发布记录

`tools/build.mjs` 的 `VERSION`、`manifest.json` 的 `version` 与 README badge 保持一致（当前 **3.0.0**）：

- **patch**：只改文档、演示页文案、工具脚本；
- **minor**：新增主题 / 词表扩充（素材与接口协议不变）；
- **major**：素材形态或对外接口协议变化（v3.0.0 即素材形态换代：v2 帧驱动 → GIF 守成直挂）。

**定版发布流程**（`releases/` 目录归档已废止，版本化发布 = GitHub Release）：

1. `python3 tools/release.py --zip` 出包，记下 `dist/RELEASE.json` 分档指纹；
2. GitHub 建 Release（先建本体再 `gh release upload` 逐资产传 zip + sha256 文本，上传超时重试即可）；
3. 根 `CHANGELOG.md`：`[Unreleased]` 收口为 `[X.Y.Z] - YYYY-MM-DD` 定版段，补 Release 链接；
4. README badge 与 `tools/build.mjs` 的 `VERSION` 同步。

版本叙事与历史沿革见根 [`CHANGELOG.md`](../CHANGELOG.md) 与仓库 [Releases](https://github.com/linview/sprite-xiaodai/releases)。

---

*配套：接入看 [使用文档](使用文档.md)，v3 架构与协议看 [design/system_architecture_v3.0.md](design/system_architecture_v3.0.md)，研发故事看 [研发过程纪实](研发过程纪实.md)。*
