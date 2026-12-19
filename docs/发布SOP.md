# 发布 SOP · 从工程仓到瘦身交付包

> **一句话原则**：工程仓保持完整（原始素材、插值管线、单帧图、预览 GIF、源码、校验脚本一个都不删），
> **瘦身只发生在发布产物里**。`dist/` 是纯输出，随时可以删掉重新生成；工程仓是唯一事实来源。

---

## 1. 为什么要分两层

早期我们直接在工程目录里"删掉用不到的东西"来瘦身，结果踩了两个坑：

1. **删掉的是管线产物**（单帧图、预览 GIF），一旦要重新出图或回归校验就得从备份里恢复；
2. **清单悬空引用**：交付包不 ship 单帧图，但 `manifest.json` 里仍留着 `frames[].png`，
   演示页的胶片条就去加载不存在的文件——**页面上一排裂图，而自检脚本全绿**。

所以改成：**工程仓不动，交付由一条流水线从工程仓"投影"出来**，并在流水线里加一道
「清单里出现的每个路径都必须在本档内存在」的自检，专门堵上面第 2 类问题。

---

## 2. 交付边界

| 进交付包 | 不进交付包 | 原因 |
|---|---|---|
| `xiaodai.js` | `src/` `tools/` `*.py` | 源码与工具是研发资产 |
| `sheets/`（sprite sheet） | `frames/` `frames_alpha/` `frames16/` `frames16_alpha/` | 单帧图运行时用不到，可由管线重新生成 |
| `index.html` `preview-reaction-bot.html` | `gif/` | 预览动图运行时用不到 |
| `docs/` `README.md` | `raw/` `interp-experiment/` | 上游原图与插值管线是工程资产 |
| `manifest.json`（仅标准档，便于排查） | `dist/` | 发布产物本身，不递归打包 |

**硬性规则**：交付档的 `manifest.json`（以及内联进 `xiaodai.js` 的那份）
**不允许引用本档没有打包的文件**。流水线会裁掉 `frames[].png / .alpha`、`gif`、
`webp_alpha`、`loop_*` 等字段，并在自检阶段逐条核对。

---

## 3. 一键发布

```bash
python3 tools/release.py            # 预检 → 构建 → 组装三档 → 自检 → 写 dist/RELEASE.json
python3 tools/release.py --zip      # 同上，额外打出三个 zip
python3 tools/release.py --skip-verify   # 素材没动过、只想重出包时跳过预检
python3 tools/release.py --quality 92    # WebP 画质（默认 88）
```

### 五个阶段

| 阶段 | 做什么 | 失败即终止 |
|---|---|---|
| ① 预检 | `node tools/verify.mjs`（运行时逻辑 24 项）+ `python3 tools/verify_assets.py`（素材像素 9 项） | ✅ |
| ② 构建 | `node tools/build.mjs` 由 `src/` 重新生成 `xiaodai.js` 与两个演示页 | ✅ |
| ③ 组装 | 生成三档产物（见下表）；标准档会**裁剪清单并用裁剪后的清单重新构建 `xiaodai.js`** | ✅ |
| ④ 自检 | 边界检查（工程资产不得出现）+ 清单路径全部存在 + Node 冒烟（require / 短语展开 / 情绪识别） | 报告问题 |
| ⑤ 清单 | 写 `dist/RELEASE.json`（时间、档位、文件数、体积、主题列表、`xiaodai.js` 的 sha256） | — |

### 三档产物

| 档位 | 目录 | 体积 | 内容 | 适合 |
|---|---|---|---|---|
| 标准交付 | `dist/release-full/` | **38 MB** | PNG sheet（12 主题 × 8/16 帧 × opaque/alpha）+ 页面 + 文档 | 首次接入、想留 PNG 原图、需要 opaque 图层 |
| 轻量交付 | `dist/release-min/` | **2.6 MB** | WebP sheet（12 主题）+ 页面 + 文档 | 绝大多数前端场景 |
| 极简交付 | `dist/release-min-bot/` | **1.7 MB** | WebP sheet（仅 16 帧）+ `xiaodai.js`，无页面 | 只要 Reaction Bot（它只用 16 帧） |

WebP 档的画质依据：6 张 16 帧透明 sheet 从 PNG 10.98 MB → WebP q88 **1.61 MB**，
合成 PSNR 42.6 dB（肉眼无差），**alpha 通道误差 0.00**（透明与抗锯齿完全保留）。

三档的差异（务必告诉接入方）：

- 轻量/极简档的素材是 `.webp`，清单里 `sheet_alpha` 已指向它；
- 轻量/极简档没有 opaque 图层，`setLayer('opaque')` 会回退到透明 sheet；
- 极简档没有 8 帧主题，`setVariant(id, 8)` 与 `new XiaodaiAgent(el, { theme: 'waiting' })`
  （不带 `_16`）会报「未知情绪主题」——用 `theme: 'waiting_16'` 或直接用 Reaction Bot；
- 三档都没有单帧图，演示页胶片条会自动改为从 sheet 切帧。

---

## 4. 发布前的人工验收（5 分钟）

脚本只能保证"结构对"，下面几项要人眼看：

1. 打开 `dist/release-full/index.html` 与 `#/bot`：角色正常播放，**胶片条 16 帧缩略图全部有图**（不是裂图）。
2. 把舞台背景改成深色（`#12161f`）看一眼：头发外沿没有浅色描边，脚下没有横线。
3. 改 `basePath` 指向 CDN 或子路径，确认 sheet 能加载（控制台无 404）。
4. 确认页面里没有引用 `frames/`、`gif/`、`raw/` 等未打包路径（控制台 Network 面板过滤 404）。
5. 极简档用一个最小页面验一次：`new XiaodaiReactionBot(el, { theme: 'answering' })` 能跑、`frame` 事件正常。

---

## 5. 常见坑

| 现象 | 原因 | 处理 |
|---|---|---|
| 演示页胶片条全是裂图 | 清单引用了未打包的单帧图 | 交付档必须裁剪清单；自检第 ④ 步会拦住 |
| 改了素材忘了重建 | `xiaodai.js` 内联的是构建时的清单 | 走 `tools/release.py`，不要手改 `xiaodai.js` |
| 缩放时出黑边 | 透明区 RGB 是黑的 | 跑 `tools/fix_alpha.py`（必须最后跑） |
| 轻量档 `setLayer('opaque')` 没反应 | 该档没打包 opaque sheet | 属预期，回退到透明 sheet |
| 交付包越做越大 | 有人往 `dist/` 里手放文件 | `dist/` 只能由流水线生成，发布前先 `rm -rf dist` |

---

## 6. 回滚与重生成

- `dist/` 完全是输出：`rm -rf dist && python3 tools/release.py` 即可从工程仓重新生成。
- 工程仓不做破坏性瘦身；要"瘦身"请改流水线里的 `FULL_INCLUDE` / 档位定义，不要删工程文件。
- 每次发布都会写 `dist/RELEASE.json`，含 `xiaodai.js` 的 sha256，可用于核对线上版本。

---

## 7. 版本号

`xiaodai.js` 头部与 `manifest.json` 的 `version` 保持一致（当前 `2.0.1`）：

- **patch**：只改文档、演示页文案、工具脚本；
- **minor**：新增短语 / 情绪 / 顿挫配置，素材不变；
- **major**：素材或帧位模型变化（需重跑素材管线并重新发布三档）。

---

*配套：接入看 [使用文档](使用文档.md)，继续迭代看 [开发文档](开发文档.md)，研发故事看 [研发过程纪实](研发过程纪实.md)。*
