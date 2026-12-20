# releases —— 发布包归档

这个目录存放**已定版、要长期留档**的交付包，会随仓库一起提交（`dist/` 则被 `.gitignore` 排除，属于可随时重建的构建输出）。

两者的区别只有一点：`dist/` 是"当前这一次构建的结果"；`releases/` 是"发出去的每一版存根"。

## 版本沿革

| 版本 | 素材形态 | 归档内容 |
|---|---|---|
| **v3.0.0（现行）** | 守成 GIF 档：6 主题 × `{theme}_32.gif`（320×364，5s 循环直挂） | `v3.0.0/release-min/` + `v3.0.0/release-min-bot/` + 两个 zip；线上发布见 [GitHub Release v3.0.0](https://github.com/linview/sprite-xiaodai/releases/tag/v3.0.0) |
| v2.0.1 | v2 帧驱动：WebP sheet（12 主题） | `v2.0.1/`（历史留档，帧驱动 API 已随 v3 退役） |

## v3.0.0 三档交付包

| 档位 | 体积 | 内容 | 归档位置 |
|---|---|---|---|
| `release-min` | **4.5 MB** | `xiaodai.js` + `gif/`（6 张守成 GIF）+ 裁剪清单 + 轻量 README | `v3.0.0/release-min/` |
| `release-min-bot` | **4.6 MB** | min + 两个演示页 + 文档正文 | `v3.0.0/release-min-bot/` |
| `release-full` | 33 MB | GIF 素材 + 页面 + 全部文档（含 POC 留档 WebP 引用） | 未归档，需要时一条命令重建 |

`release-full` 不进归档：它是工程仓 `gif/` + `docs/` 的原样投影，由 `python3 tools/release.py --zip` 重建，结果逐字节稳定。

## 目录结构（v3.0.0）

```
releases/
  v3.0.0/
    release-min/                      # 轻量交付：纯运行时接入
      xiaodai.js                      # 单文件程序，清单已内联（webp_archive 引用已裁剪）
      gif/*_32.gif  ×6                # 守成 GIF（320×364，透明背景，5s 循环）
      manifest.json                   # 同内容清单，仅供排查
      README.md                       # 轻量包说明（v3 接入示例）
    xiaodai-sprite-min.zip            # 4.46 MB

    release-min-bot/                  # 演示交付：开箱即看 Reaction Bot
      （min 全部内容）
      index.html                      # 演示首页（#/ 总览、#/bot Reaction Bot）
      preview-reaction-bot.html       # 独立 Reaction Bot 演示页
      docs/*.md  ×5                   # 使用 / 开发 / 研发纪实 / 发布 SOP / WebP 留档说明
      docs/images/*.svg  ×5           # 矢量配图（过程截图 PNG 未打包）
    xiaodai-sprite-min-bot.zip        # 4.52 MB
```

## 各档差异（选之前先看这个）

| | `release-min` | `release-min-bot` |
|---|---|---|
| 运行时（`xiaodai.js` + `gif/`） | ✅ | ✅ |
| 演示页面 | ❌ | ✅ 两个 |
| 文档 | ❌（包内轻量 README） | ✅ 五份 md + 5 张 SVG |
| 清单 `webp_archive` | 已裁剪（留档引用不悬空） | 已裁剪 |

纯后端/嵌入接入、自己会写页面，选 `release-min`；要开箱演示给非技术同学看，选 `release-min-bot`。

## 重新生成

```bash
# 三档齐全 + RELEASE.json + 三个 zip（预检 42 + 8 项校验，pyenv 3.11.13）
python3 tools/release.py --zip

# 只出轻量档 / 演示档（GIF 原样直拷，无转码）
python3 tools/pack_min.py --out dist/release-min
python3 tools/pack_min.py --out dist/release-min-bot --with-demo
```
