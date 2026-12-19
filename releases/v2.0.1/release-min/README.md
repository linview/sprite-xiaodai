# magic-xiaodai 轻量运行时包

情绪 sprite + Reaction Bot，零依赖，解压即用。当前包 **12 个主题**。

## 里面有什么

| 文件 | 说明 |
|---|---|
| `xiaodai.js` | 单文件程序（清单已内联），浏览器全局 `Xiaodai` / CommonJS 两用 |
| `sheets/*.webp` | 透明 sprite sheet，WebP q88，alpha 无损 |
| `manifest.json` | 同内容清单，仅供排查；运行时读的是 `xiaodai.js` 内联的那份 |
| `index.html` | 演示首页（`#/` 总览、`#/bot` Reaction Bot） |
| `preview-reaction-bot.html` | 独立的 Reaction Bot 演示页 |
| `docs/*.md` | 使用文档、开发文档、研发过程纪实 |

## 主题

| 主题 | 帧数 | fps | sheet |
|---|---|---|---|
| `waiting` | 8 | 5.0 | `sheets/waiting_alpha.webp` |
| `working` | 8 | 6.0 | `sheets/working_alpha.webp` |
| `answering` | 8 | 6.0 | `sheets/answering_alpha.webp` |
| `confused` | 8 | 5.0 | `sheets/confused_alpha.webp` |
| `apologizing` | 8 | 5.0 | `sheets/apologizing_alpha.webp` |
| `overwhelmed` | 8 | 5.0 | `sheets/overwhelmed_alpha.webp` |
| `answering_16` | 16 | 7.5 | `sheets/answering_16_stable_alpha.webp` |
| `overwhelmed_16` | 16 | 6.0 | `sheets/overwhelmed_16_stable_alpha.webp` |
| `waiting_16` | 16 | 6.5 | `sheets/waiting_16_stable_alpha.webp` |
| `working_16` | 16 | 8.0 | `sheets/working_16_stable_alpha.webp` |
| `confused_16` | 16 | 6.5 | `sheets/confused_16_stable_alpha.webp` |
| `apologizing_16` | 16 | 6.4 | `sheets/apologizing_16_stable_alpha.webp` |

- 8 帧主题：`waiting`、`working`、`answering`、`confused`、`apologizing`、`overwhelmed`
- 16 帧主题：`answering_16`、`overwhelmed_16`、`waiting_16`、`working_16`、`confused_16`、`apologizing_16`

## 接入

```html
<script src="xiaodai.js"></script>
<div id="xiaodai"></div>
<script>
  const agent = new Xiaodai.XiaodaiAgent('#xiaodai', {
    theme: 'waiting',
    layer: 'alpha',
  });
  agent.play();
</script>
```

页面必须用 HTTP 打开（`python3 -m http.server`），`file://` 下截图画布与 sheet 会被同源策略挡住。

## 这一档缺什么

- **不含 opaque 图层**：`setLayer('opaque')` 会回退到透明 sheet，视觉上等价，只是失去不透明底。
- **不含单帧图**：需要逐帧 PNG 请用 `release-full` 档。
- **不含过程截图**：`docs/images/` 里的 PNG 约 5.8 MB，未随轻量档发布，见工程仓。

## 提示

- 主题名区分档位：8 帧是 `waiting`，16 帧是 `waiting_16`。用错会报未知主题。
- 极轻量的 bot 包（`release-min-bot`）只有 16 帧主题，本包两者都有。
