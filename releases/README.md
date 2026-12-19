# releases —— 发布包归档

这个目录存放**已定版、要长期留档**的交付包，会随仓库一起提交（`dist/` 则被 `.gitignore` 排除，属于可随时重建的构建输出）。

两者的区别只有一点：`dist/` 是"当前这一次构建的结果"；`releases/` 是"发出去的每一版存根"。

## 三档交付包

| 档位 | 体积 | 主题 | 内容 | 归档位置 |
|---|---|---|---|---|
| `release-full` | 37.96 MB | 12 | PNG sheet（opaque + alpha）+ 页面 + 文档 | 未归档，需要时重建 |
| **`release-min`** | **2.64 MB** | **12** | **WebP sheet + 页面 + 文档** | `v2.0.1/release-min/` |
| `release-min-bot` | 1.69 MB | 6（仅 16 帧） | WebP sheet，无页面 | `v2.0.1/release-min-bot/` |

`release-full` 不进归档，因为它是 12 张 PNG sheet 的原样副本（16 MB → 打包 38 MB），由 `sheets/` 一条命令重建，结果逐字节稳定。

## 目录结构

```
releases/
  v2.0.1/
    release-min/                      # 轻量交付：12 主题 + 页面 + 文档
      xiaodai.js                      # 单文件程序，清单已内联
      sheets/*.webp  ×12              # 6 张 16 帧 + 6 张 8 帧，WebP q88
      manifest.json                   # 同内容清单，仅供排查
      index.html                      # 演示首页（#/ 总览、#/bot Reaction Bot）
      preview-reaction-bot.html       # 独立 Reaction Bot 演示页
      README.md                       # 交付说明（接入示例、缺什么）
      docs/*.md  ×4                   # 使用 / 开发 / 研发纪实 / 发布 SOP
      docs/images/*.svg  ×5           # 矢量配图（过程截图 PNG 未打包）
    xiaodai-sprite-min.zip            # 上述目录的 zip，2.4 MB

    release-min-bot/                  # 极简运行时包：仅 6 个 16 帧主题
      xiaodai.js
      sheets/*.webp  ×6
      manifest.json
    xiaodai-sprite-min-bot.zip        # 1.6 MB
```

## 为什么 min 只 2.64 MB，full 要 38 MB

同 12 个主题、同样 320×364 帧，差别只在编码：

| | PNG | WebP q88 |
|---|---|---|
| 12 张透明 sheet | 16.12 MB | 2.36 MB |
| 合成 PSNR | — | 42.6 dB（肉眼无差） |
| alpha 误差 | — | 0.00（完全保留） |

PNG 对 photographic 内容几乎压不动，WebP 能压到约 1/6.8。交付时优先用 min 档，除非对方明确要 PNG 原图或 opaque 图层。

## 各档差异（选之前先看这个）

| | `release-min` | `release-min-bot` |
|---|---|---|
| 8 帧主题 | ✅ `waiting` / `working` / … | ❌ 只有 `_16` |
| 16 帧主题 | ✅ `waiting_16` / … | ✅ |
| 演示页面 | ✅ 两个 | ❌ |
| 文档 | ✅ 四份 md + 5 张 SVG | ❌ |
| `setLayer('opaque')` | 回退到透明 sheet | 回退到透明 sheet |

需要 8 帧（更省流、动作更"顿"）或要让对方自己打开页面看效果，选 `release-min`；只做 Reaction Bot 且在意首屏体积，选 `release-min-bot`。

## 重新生成

```bash
# 三档齐全 + RELEASE.json + 三个 zip（约 1 分钟，含 29 + 9 项校验）
python3 tools/release.py --zip

# 只出轻量档
python3 tools/pack_min.py --out dist/release-min --quality 88 --with-demo

# 只出极简档
python3 tools/pack_min.py --out dist/release-min-bot --quality 88 --bot-only
```

`--with-demo` 会自动带上两个页面、四份文档正文和矢量配图；正文里引用到未打包的过程截图时，图片语法会被换成一行说明，避免包内文档裂图。

## 新增版本的规矩

1. 产物先落到 `dist/`，跑完自检再拷进 `releases/v<版本号>/`。
2. 版本号规则见 [发布 SOP](../docs/发布SOP.md)：patch 改文档与工具，minor 加短语 / 情绪，major 动素材或帧位模型。
3. 旧版本目录**不删**。要看某次发布的原始产物，就翻对应的 `v*` 目录，不必指望能重建出逐字节相同的结果。

## v2.0.0 与 v2.0.1 的关系

v2.0.0 的原始归档打于 2026-12-13，早于 issue #1/#2 的主题切换修复（`request()` 提前改写
`baseId` 导致 `setEmotion()` 永不执行——情绪切换全部静默失效，详见
[issue #2](https://github.com/linview/sprite-xiaodai/issues/2)）。

- **正式修复版本是 `v2.0.1/`**（2026-12-19 归档）：修复后的代码 + 包内版本号 2.0.1，接入请用它。
- `v2.0.0/` 目录已于 2026-12-18 原地重建：内容与 v2.0.1 的代码**功能等价、仅包内版本号为
  2.0.0**，保留它是为了给已按 v2.0.0 入口的下载者一个可用的档位；GitHub Release v2.0.0 页
  同样如此并已标注请用 v2.0.1。
- 原始坏档字节（md5 `4aab00fe38b8272c11a2110fa1f0efbd`（min）/ `c46e19d7167e9093edfb09461b43f536`
  （min-bot））从未从 git 历史消失，如需考证请翻 2026-12-18 之前的 `releases/v2.0.0/`。
